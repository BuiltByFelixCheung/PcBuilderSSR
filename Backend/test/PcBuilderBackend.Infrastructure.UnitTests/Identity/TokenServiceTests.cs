using FluentAssertions;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using PcBuilderBackend.Application.Common.Options;
using PcBuilderBackend.Infrastructure.Identity;
using PcBuilderBackend.Infrastructure.Persistence.Identity;

namespace PcBuilderBackend.Infrastructure.UnitTests.Identity;

public class TokenServiceTests
{
    [Fact]
    public async Task A_just_rotated_refresh_token_issues_another_pair_without_revoking_the_family()
    {
        await using var db = CreateDb();
        var user = await AddUserAsync(db);
        var service = CreateService(db);

        var issued = await service.IssueTokenPairAsync(
            new(user.Id, user.Email!, user.UserName!, []),
            CancellationToken.None);
        var rotated = await service.RotateAsync(issued.RefreshToken, CancellationToken.None);

        var concurrent = await service.RotateAsync(issued.RefreshToken, CancellationToken.None);

        rotated.Should().NotBeNull();
        concurrent.Should().NotBeNull();
        concurrent!.RefreshToken.Should().NotBe(rotated!.RefreshToken);
        concurrent.User.Id.Should().Be(user.Id);

        var active = await db.RefreshTokens.Where(token => token.RevokedAtUtc == null).ToListAsync();
        active.Should().HaveCount(2);
        active.Should().OnlyContain(token => token.UserId == user.Id);
    }

    [Fact]
    public async Task A_recently_rotated_token_still_succeeds_even_if_its_replacement_rotated_again()
    {
        await using var db = CreateDb();
        var user = await AddUserAsync(db);
        var service = CreateService(db);

        var first = await service.IssueTokenPairAsync(
            new(user.Id, user.Email!, user.UserName!, []),
            CancellationToken.None);
        var second = await service.RotateAsync(first.RefreshToken, CancellationToken.None);
        second.Should().NotBeNull();

        var third = await service.RotateAsync(second!.RefreshToken, CancellationToken.None);
        third.Should().NotBeNull();

        var lateConcurrent = await service.RotateAsync(first.RefreshToken, CancellationToken.None);

        lateConcurrent.Should().NotBeNull();
        lateConcurrent!.User.Id.Should().Be(user.Id);
        (await db.RefreshTokens.CountAsync(token => token.RevokedAtUtc == null)).Should().Be(2);
    }

    [Fact]
    public async Task Reuse_after_the_grace_window_revokes_the_family()
    {
        await using var db = CreateDb();
        var user = await AddUserAsync(db);
        var service = CreateService(db);

        var issued = await service.IssueTokenPairAsync(
            new(user.Id, user.Email!, user.UserName!, []),
            CancellationToken.None);
        var rotated = await service.RotateAsync(issued.RefreshToken, CancellationToken.None);
        rotated.Should().NotBeNull();

        var original = await db.RefreshTokens.SingleAsync(token => token.RevokedAtUtc != null);
        original.RevokedAtUtc = DateTime.UtcNow.AddMinutes(-2);
        await db.SaveChangesAsync();

        var reused = await service.RotateAsync(issued.RefreshToken, CancellationToken.None);

        reused.Should().BeNull();
        (await db.RefreshTokens.CountAsync(token => token.RevokedAtUtc == null)).Should().Be(0);
    }

    private static TokenService CreateService(ApplicationIdentityDbContext db) =>
        new(
            db,
            new JwtOptions
            {
                Issuer = "pcbuilder",
                Audience = "pcbuilder",
                Key = new string('k', 32),
                AccessTokenMinutes = 15,
                RefreshTokenDays = 7,
            },
            NullLogger<TokenService>.Instance);

    private static async Task<ApplicationUser> AddUserAsync(ApplicationIdentityDbContext db)
    {
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid(),
            UserName = "ada",
            NormalizedUserName = "ADA",
            Email = "a@b.c",
            NormalizedEmail = "A@B.C",
            SecurityStamp = Guid.NewGuid().ToString(),
        };
        db.Users.Add(user);
        await db.SaveChangesAsync();
        return user;
    }

    private static ApplicationIdentityDbContext CreateDb()
    {
        var options = new DbContextOptionsBuilder<ApplicationIdentityDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;
        var db = new ApplicationIdentityDbContext(options);
        db.Database.EnsureCreated();
        return db;
    }
}
