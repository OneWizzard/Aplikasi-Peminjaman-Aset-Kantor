package com.kantor.aset.service;

import com.kantor.aset.dto.Dtos.AssetRequest;
import com.kantor.aset.dto.Dtos.AssetResponse;
import com.kantor.aset.dto.Dtos.BookedRange;
import com.kantor.aset.entity.Asset;
import com.kantor.aset.entity.AssetStatus;
import com.kantor.aset.entity.LoanRequest;
import com.kantor.aset.entity.LoanStatus;
import com.kantor.aset.repository.AssetRepository;
import com.kantor.aset.repository.LoanRequestRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class AssetService {

    private final AssetRepository assetRepository;
    private final LoanRequestRepository loanRequestRepository;

    public AssetService(AssetRepository assetRepository, LoanRequestRepository loanRequestRepository) {
        this.assetRepository = assetRepository;
        this.loanRequestRepository = loanRequestRepository;
    }

    public List<AssetResponse> getAllAssets() {
        return toResponses(assetRepository.findAllByOrderByIdDesc());
    }

    public List<AssetResponse> getAvailableAssetsForUser() {
        // User melihat aset selain TIDAK_TERSEDIA (aset DIPINJAM tetap tampil agar user bisa ajukan di tanggal lain)
        return toResponses(assetRepository.findByStatusNotOrderByIdDesc(AssetStatus.TIDAK_TERSEDIA));
    }

    @Transactional
    public AssetResponse createAsset(AssetRequest request) {
        String code = request.assetCode().trim();
        if (assetRepository.existsByAssetCodeIgnoreCase(code)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kode aset sudah digunakan");
        }

        Asset asset = new Asset(request.name().trim(), code, request.category().trim(), request.status());
        return toResponse(assetRepository.save(asset), List.of());
    }

    @Transactional
    public AssetResponse updateAsset(Long id, AssetRequest request) {
        Asset asset = assetRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Aset tidak ditemukan"));

        String code = request.assetCode().trim();
        if (assetRepository.existsByAssetCodeIgnoreCaseAndIdNot(code, id)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kode aset sudah digunakan oleh aset lain");
        }

        asset.setName(request.name().trim());
        asset.setAssetCode(code);
        asset.setCategory(request.category().trim());
        asset.setStatus(request.status());

        List<BookedRange> activeBookings = loanRequestRepository
                .findByAssetIdAndStatus(id, LoanStatus.DISETUJUI)
                .stream()
                .sorted(Comparator.comparing(LoanRequest::getStartDate))
                .map(loan -> new BookedRange(loan.getStartDate(), loan.getEndDate()))
                .toList();

        return toResponse(assetRepository.save(asset), activeBookings);
    }

    @Transactional
    public void deleteAsset(Long id) {
        Asset asset = assetRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Aset tidak ditemukan"));

        boolean hasActiveLoan = loanRequestRepository.existsByAssetIdAndStatusIn(
                id, List.of(LoanStatus.MENUNGGU, LoanStatus.DISETUJUI)
        );
        if (hasActiveLoan) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Aset tidak dapat dihapus karena sedang dipinjam atau memiliki pengajuan yang menunggu"
            );
        }

        // Lepas relasi foreign key dari riwayat lama (DITOLAK / DIKEMBALIKAN) agar penghapusan aman
        List<LoanRequest> oldLoans = loanRequestRepository.findByAssetId(id);
        for (LoanRequest loan : oldLoans) {
            loan.setAsset(null);
        }
        if (!oldLoans.isEmpty()) {
            loanRequestRepository.saveAll(oldLoans);
        }

        assetRepository.delete(asset);
    }

    private List<AssetResponse> toResponses(List<Asset> assets) {
        Map<Long, List<BookedRange>> bookingsByAsset = new HashMap<>();
        for (LoanRequest loan : loanRequestRepository.findByStatusOrderByStartDateAsc(LoanStatus.DISETUJUI)) {
            if (loan.getAsset() != null) {
                bookingsByAsset
                        .computeIfAbsent(loan.getAsset().getId(), ignored -> new ArrayList<>())
                        .add(new BookedRange(loan.getStartDate(), loan.getEndDate()));
            }
        }
        return assets.stream()
                .map(asset -> toResponse(asset, bookingsByAsset.getOrDefault(asset.getId(), List.of())))
                .toList();
    }

    private AssetResponse toResponse(Asset asset, List<BookedRange> activeBookings) {
        return new AssetResponse(
                asset.getId(),
                asset.getName(),
                asset.getAssetCode(),
                asset.getCategory(),
                asset.getStatus(),
                activeBookings
        );
    }
}
