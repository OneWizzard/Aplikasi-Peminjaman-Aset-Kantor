package com.kantor.aset.controller;

import com.kantor.aset.config.AuthInterceptor;
import com.kantor.aset.dto.Dtos.AssetResponse;
import com.kantor.aset.dto.Dtos.LoanCreateRequest;
import com.kantor.aset.dto.Dtos.LoanResponse;
import com.kantor.aset.entity.User;
import com.kantor.aset.service.AssetService;
import com.kantor.aset.service.LoanService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/user")
public class UserController {

    private final AssetService assetService;
    private final LoanService loanService;

    public UserController(AssetService assetService, LoanService loanService) {
        this.assetService = assetService;
        this.loanService = loanService;
    }

    @GetMapping("/assets")
    public ResponseEntity<List<AssetResponse>> getAvailableAssets() {
        return ResponseEntity.ok(assetService.getAvailableAssetsForUser());
    }

    @GetMapping("/loans")
    public ResponseEntity<List<LoanResponse>> getMyLoans(HttpServletRequest request) {
        User currentUser = (User) request.getAttribute(AuthInterceptor.CURRENT_USER_ATTR);
        return ResponseEntity.ok(loanService.getLoansByUser(currentUser.getId()));
    }

    @PostMapping("/loans")
    public ResponseEntity<LoanResponse> createLoan(
            HttpServletRequest request,
            @Valid @RequestBody LoanCreateRequest loanRequest
    ) {
        User currentUser = (User) request.getAttribute(AuthInterceptor.CURRENT_USER_ATTR);
        return ResponseEntity.status(HttpStatus.CREATED).body(loanService.createLoan(currentUser, loanRequest));
    }
}
