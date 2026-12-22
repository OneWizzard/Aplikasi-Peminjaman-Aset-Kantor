package com.kantor.aset.dto;

import com.kantor.aset.entity.AssetStatus;
import com.kantor.aset.entity.LoanStatus;
import com.kantor.aset.entity.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class Dtos {

    private Dtos() {}

    public record LoginRequest(
            @NotBlank(message = "Username wajib diisi") String username,
            @NotBlank(message = "Password wajib diisi") String password
    ) {}

    public record AssetRequest(
            @NotBlank(message = "Nama aset wajib diisi")
            @Size(max = 100, message = "Nama aset maksimal 100 karakter")
            String name,
            @NotBlank(message = "Kode aset wajib diisi")
            @Size(max = 50, message = "Kode aset maksimal 50 karakter")
            String assetCode,
            @NotBlank(message = "Kategori wajib diisi")
            @Size(max = 50, message = "Kategori maksimal 50 karakter")
            String category,
            @NotNull(message = "Status ketersediaan wajib dipilih")
            AssetStatus status
    ) {}

    public record LoanCreateRequest(
            @NotNull(message = "Aset wajib dipilih") Long assetId,
            @NotNull(message = "Tanggal pinjam wajib diisi") LocalDate startDate,
            @NotNull(message = "Tanggal kembali wajib diisi") LocalDate endDate,
            @NotBlank(message = "Keperluan peminjaman wajib diisi")
            @Size(min = 3, max = 500, message = "Keperluan minimal 3 karakter dan maksimal 500 karakter")
            String purpose
    ) {}

    public record LoanActionRequest(
            @Size(max = 500, message = "Catatan maksimal 500 karakter") String adminNote
    ) {}

    public record UserResponse(Long id, String username, String fullName, Role role) {}

    public record LoginResponse(String token, UserResponse user) {}

    public record BookedRange(LocalDate startDate, LocalDate endDate) {}

    public record AssetResponse(
            Long id,
            String name,
            String assetCode,
            String category,
            AssetStatus status,
            List<BookedRange> activeBookings
    ) {}

    public record LoanResponse(
            Long id,
            Long assetId,
            String assetName,
            String assetCode,
            String assetCategory,
            Long userId,
            String borrowerName,
            String borrowerUsername,
            LocalDate startDate,
            LocalDate endDate,
            String purpose,
            LoanStatus status,
            String adminNote,
            LocalDateTime createdAt,
            LocalDateTime returnedAt
    ) {}
}
