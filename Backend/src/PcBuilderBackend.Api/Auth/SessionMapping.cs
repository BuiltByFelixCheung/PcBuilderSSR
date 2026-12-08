using PcBuilderBackend.Application.Auth.Dto;

namespace PcBuilderBackend.Api.Auth;

internal static class SessionMapping
{
    public static SessionDto ToSession(AuthTokensDto tokens) =>
        new(tokens.AccessToken, tokens.ExpiresInSeconds, tokens.User);
}