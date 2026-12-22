package com.kantor.aset.repository;

import com.kantor.aset.entity.LoanRequest;
import com.kantor.aset.entity.LoanStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

public interface LoanRequestRepository extends JpaRepository<LoanRequest, Long> {

    @EntityGraph(attributePaths = {"user", "asset"})
    List<LoanRequest> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"user", "asset"})
    List<LoanRequest> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<LoanRequest> findByAssetIdAndStatus(Long assetId, LoanStatus status);

    List<LoanRequest> findByStatusOrderByStartDateAsc(LoanStatus status);

    List<LoanRequest> findByAssetId(Long assetId);

    boolean existsByAssetIdAndStatusIn(Long assetId, List<LoanStatus> statuses);

    boolean existsByAssetIdAndStatus(Long assetId, LoanStatus status);

    // Mengecek apakah ada peminjaman DISETUJUI yang rentang tanggalnya beririsan (bentrok)
    @Query("SELECT COUNT(l) > 0 FROM LoanRequest l " +
           "WHERE l.asset.id = :assetId " +
           "AND l.status = com.kantor.aset.entity.LoanStatus.DISETUJUI " +
           "AND l.startDate <= :endDate " +
           "AND l.endDate >= :startDate")
    boolean existsOverlappingApprovedLoan(
            @Param("assetId") Long assetId,
            @Param("startDate") LocalDate startDate,
            @Param("endDate") LocalDate endDate
    );
}
