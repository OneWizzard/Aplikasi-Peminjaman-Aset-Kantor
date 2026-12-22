package com.kantor.aset.controller;

import com.kantor.aset.dto.Dtos.AssetRequest;
import com.kantor.aset.dto.Dtos.AssetResponse;
import com.kantor.aset.dto.Dtos.LoanActionRequest;
import com.kantor.aset.dto.Dtos.LoanResponse;
import com.kantor.aset.service.AssetService;
import com.kantor.aset.service.LoanService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AssetService assetService;
    private final LoanService loanService;

    public AdminController(AssetService assetService, LoanService loanService) {
        this.assetService = assetService;
        this.loanService = loanService;
    }

    @GetMapping("/assets")
    public ResponseEntity<List<AssetResponse>> getAllAssets() {
        return ResponseEntity.ok(assetService.getAllAssets());
    }

    @PostMapping("/assets")
    public ResponseEntity<AssetResponse> createAsset(@Valid @RequestBody AssetRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(assetService.createAsset(request));
    }

    @PutMapping("/assets/{id}")
    public ResponseEntity<AssetResponse> updateAsset(
            @PathVariable Long id,
            @Valid @RequestBody AssetRequest request
    ) {
        return ResponseEntity.ok(assetService.updateAsset(id, request));
    }

    @DeleteMapping("/assets/{id}")
    public ResponseEntity<Map<String, String>> deleteAsset(@PathVariable Long id) {
        assetService.deleteAsset(id);
        return ResponseEntity.ok(Map.of("message", "Aset berhasil dihapus"));
    }

    @GetMapping("/loans")
    public ResponseEntity<List<LoanResponse>> getAllLoans() {
        return ResponseEntity.ok(loanService.getAllLoans());
    }

    @PutMapping("/loans/{id}/approve")
    public ResponseEntity<LoanResponse> approveLoan(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) LoanActionRequest request
    ) {
        return ResponseEntity.ok(loanService.approveLoan(id, request != null ? request.adminNote() : null));
    }

    @PutMapping("/loans/{id}/reject")
    public ResponseEntity<LoanResponse> rejectLoan(
            @PathVariable Long id,
            @Valid @RequestBody(required = false) LoanActionRequest request
    ) {
        return ResponseEntity.ok(loanService.rejectLoan(id, request != null ? request.adminNote() : null));
    }

    @PutMapping("/loans/{id}/return")
    public ResponseEntity<LoanResponse> returnLoan(@PathVariable Long id) {
        return ResponseEntity.ok(loanService.returnLoan(id));
    }
}
