package com.kantor.aset.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "loan_requests")
public class LoanRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Nullable agar riwayat peminjaman lama tetap tersimpan jika aset dihapus
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "asset_id", nullable = true)
    private Asset asset;

    // Snapshot info aset supaya riwayat tetap terbaca walaupun aset sudah dihapus
    @Column(nullable = false, length = 100)
    private String assetNameSnapshot;

    @Column(nullable = false, length = 50)
    private String assetCodeSnapshot;

    @Column(nullable = false, length = 50)
    private String assetCategorySnapshot;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private LocalDate startDate;

    @Column(nullable = false)
    private LocalDate endDate;

    @Column(nullable = false, length = 500)
    private String purpose;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private LoanStatus status = LoanStatus.MENUNGGU;

    @Column(length = 500)
    private String adminNote;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    private LocalDateTime returnedAt;

    public LoanRequest() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Asset getAsset() {
        return asset;
    }

    public void setAsset(Asset asset) {
        this.asset = asset;
    }

    public String getAssetNameSnapshot() {
        return assetNameSnapshot;
    }

    public void setAssetNameSnapshot(String assetNameSnapshot) {
        this.assetNameSnapshot = assetNameSnapshot;
    }

    public String getAssetCodeSnapshot() {
        return assetCodeSnapshot;
    }

    public void setAssetCodeSnapshot(String assetCodeSnapshot) {
        this.assetCodeSnapshot = assetCodeSnapshot;
    }

    public String getAssetCategorySnapshot() {
        return assetCategorySnapshot;
    }

    public void setAssetCategorySnapshot(String assetCategorySnapshot) {
        this.assetCategorySnapshot = assetCategorySnapshot;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDate startDate) {
        this.startDate = startDate;
    }

    public LocalDate getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDate endDate) {
        this.endDate = endDate;
    }

    public String getPurpose() {
        return purpose;
    }

    public void setPurpose(String purpose) {
        this.purpose = purpose;
    }

    public LoanStatus getStatus() {
        return status;
    }

    public void setStatus(LoanStatus status) {
        this.status = status;
    }

    public String getAdminNote() {
        return adminNote;
    }

    public void setAdminNote(String adminNote) {
        this.adminNote = adminNote;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getReturnedAt() {
        return returnedAt;
    }

    public void setReturnedAt(LocalDateTime returnedAt) {
        this.returnedAt = returnedAt;
    }
}
