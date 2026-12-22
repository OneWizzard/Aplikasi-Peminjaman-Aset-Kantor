package com.kantor.aset.service;

import com.kantor.aset.dto.Dtos.LoanCreateRequest;
import com.kantor.aset.dto.Dtos.LoanResponse;
import com.kantor.aset.entity.Asset;
import com.kantor.aset.entity.AssetStatus;
import com.kantor.aset.entity.LoanRequest;
import com.kantor.aset.entity.LoanStatus;
import com.kantor.aset.entity.User;
import com.kantor.aset.repository.AssetRepository;
import com.kantor.aset.repository.LoanRequestRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class LoanService {

    private final LoanRequestRepository loanRequestRepository;
    private final AssetRepository assetRepository;

    public LoanService(LoanRequestRepository loanRequestRepository, AssetRepository assetRepository) {
        this.loanRequestRepository = loanRequestRepository;
        this.assetRepository = assetRepository;
    }

    public List<LoanResponse> getAllLoans() {
        return loanRequestRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(this::toResponse)
                .toList();
    }

    public List<LoanResponse> getLoansByUser(Long userId) {
        return loanRequestRepository.findByUserIdOrderByCreatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public LoanResponse createLoan(User user, LoanCreateRequest request) {
        if (request.startDate().isBefore(LocalDate.now(ZoneId.of("Asia/Jakarta")))) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tanggal pinjam tidak boleh lebih awal dari hari ini"
            );
        }

        if (request.endDate().isBefore(request.startDate())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tanggal kembali tidak boleh lebih awal dari tanggal pinjam"
            );
        }

        Asset asset = assetRepository.findById(request.assetId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Aset tidak ditemukan"));

        if (asset.getStatus() == AssetStatus.TIDAK_TERSEDIA) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Aset sedang tidak tersedia untuk dipinjam");
        }

        if (loanRequestRepository.existsOverlappingApprovedLoan(asset.getId(), request.startDate(), request.endDate())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Aset sedang dipinjam pada rentang tanggal yang bentrok"
            );
        }

        LoanRequest loan = new LoanRequest();
        loan.setAsset(asset);
        loan.setAssetNameSnapshot(asset.getName());
        loan.setAssetCodeSnapshot(asset.getAssetCode());
        loan.setAssetCategorySnapshot(asset.getCategory());
        loan.setUser(user);
        loan.setStartDate(request.startDate());
        loan.setEndDate(request.endDate());
        loan.setPurpose(request.purpose().trim());
        loan.setStatus(LoanStatus.MENUNGGU);
        loan.setCreatedAt(LocalDateTime.now());

        return toResponse(loanRequestRepository.save(loan));
    }

    @Transactional
    public LoanResponse approveLoan(Long loanId, String adminNote) {
        LoanRequest loan = loanRequestRepository.findById(loanId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pengajuan tidak ditemukan"));

        if (loan.getStatus() != LoanStatus.MENUNGGU) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hanya pengajuan berstatus Menunggu yang dapat disetujui");
        }

        Asset assetRef = loan.getAsset();
        if (assetRef == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Aset terkait sudah tidak tersedia");
        }
        // Kunci baris aset agar dua persetujuan bersamaan tidak meloloskan jadwal bentrok
        Asset asset = assetRepository.findByIdForUpdate(assetRef.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Aset terkait sudah tidak tersedia"));
        if (asset.getStatus() == AssetStatus.TIDAK_TERSEDIA) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Aset sedang ditandai tidak tersedia");
        }

        // Status loan ini masih MENUNGGU sehingga tidak mungkin bentrok dengan dirinya sendiri
        if (loanRequestRepository.existsOverlappingApprovedLoan(asset.getId(), loan.getStartDate(), loan.getEndDate())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tidak dapat menyetujui: jadwal bentrok dengan peminjaman lain yang sudah disetujui"
            );
        }

        loan.setStatus(LoanStatus.DISETUJUI);
        loan.setAdminNote(trimOrNull(adminNote));
        asset.setStatus(AssetStatus.DIPINJAM);
        assetRepository.save(asset);

        return toResponse(loanRequestRepository.save(loan));
    }

    @Transactional
    public LoanResponse rejectLoan(Long loanId, String adminNote) {
        LoanRequest loan = loanRequestRepository.findById(loanId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pengajuan tidak ditemukan"));

        if (loan.getStatus() != LoanStatus.MENUNGGU) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hanya pengajuan berstatus Menunggu yang dapat ditolak");
        }

        String cleanedNote = trimOrNull(adminNote);
        if (cleanedNote == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Catatan alasan penolakan wajib diisi");
        }

        loan.setStatus(LoanStatus.DITOLAK);
        loan.setAdminNote(cleanedNote);
        return toResponse(loanRequestRepository.save(loan));
    }

    @Transactional
    public LoanResponse returnLoan(Long loanId) {
        LoanRequest loan = loanRequestRepository.findById(loanId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Pengajuan tidak ditemukan"));

        if (loan.getStatus() != LoanStatus.DISETUJUI) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Hanya peminjaman berstatus Disetujui yang dapat ditandai dikembalikan"
            );
        }

        loan.setStatus(LoanStatus.DIKEMBALIKAN);
        loan.setReturnedAt(LocalDateTime.now());
        LoanRequest saved = loanRequestRepository.save(loan);

        Asset asset = saved.getAsset();
        if (asset != null && asset.getStatus() != AssetStatus.TIDAK_TERSEDIA
                && !loanRequestRepository.existsByAssetIdAndStatus(asset.getId(), LoanStatus.DISETUJUI)) {
            asset.setStatus(AssetStatus.TERSEDIA);
            assetRepository.save(asset);
        }

        return toResponse(saved);
    }

    private String trimOrNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private LoanResponse toResponse(LoanRequest loan) {
        return new LoanResponse(
                loan.getId(),
                loan.getAsset() != null ? loan.getAsset().getId() : null,
                loan.getAssetNameSnapshot(),
                loan.getAssetCodeSnapshot(),
                loan.getAssetCategorySnapshot(),
                loan.getUser().getId(),
                loan.getUser().getFullName(),
                loan.getUser().getUsername(),
                loan.getStartDate(),
                loan.getEndDate(),
                loan.getPurpose(),
                loan.getStatus(),
                loan.getAdminNote(),
                loan.getCreatedAt(),
                loan.getReturnedAt()
        );
    }
}
