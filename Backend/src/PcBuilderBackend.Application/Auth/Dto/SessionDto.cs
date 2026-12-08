namespace PcBuilderBackend.Application.Auth.Dto;

public record SessionDto(
    string AccessToken,
    int ExpiresInSeconds,
    CurrentUserDto User);