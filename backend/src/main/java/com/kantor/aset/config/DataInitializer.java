package com.kantor.aset.config;

import com.kantor.aset.entity.Asset;
import com.kantor.aset.entity.AssetStatus;
import com.kantor.aset.entity.Role;
import com.kantor.aset.entity.User;
import com.kantor.aset.repository.AssetRepository;
import com.kantor.aset.repository.UserRepository;
import com.kantor.aset.service.AuthService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final AssetRepository assetRepository;
    private final AuthService authService;

    public DataInitializer(UserRepository userRepository, AssetRepository assetRepository, AuthService authService) {
        this.userRepository = userRepository;
        this.assetRepository = assetRepository;
        this.authService = authService;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            userRepository.saveAll(List.of(
                    new User("admin", authService.hashPassword("admin123"), "Administrator", Role.ADMIN),
                    new User("user1", authService.hashPassword("user123"), "Anindita", Role.USER),
                    new User("user2", authService.hashPassword("user123"), "Freyana", Role.USER)
            ));
        }

        if (assetRepository.count() == 0) {
            assetRepository.saveAll(List.of(
                    new Asset("Laptop ThinkPad X1 Carbon", "LPT-001", "Laptop", AssetStatus.TERSEDIA),
                    new Asset("MacBook Pro 14\"", "LPT-002", "Laptop", AssetStatus.TERSEDIA),
                    new Asset("Proyektor Epson EB-X51", "PRJ-001", "Proyektor", AssetStatus.TERSEDIA),
                    new Asset("Kamera Sony A7 III", "KMR-001", "Kamera", AssetStatus.TERSEDIA),
                    new Asset("Microphone Rode Wireless Go II", "AUD-001", "Audio", AssetStatus.TERSEDIA),
                    new Asset("Tripod Manfrotto Compact", "AKS-001", "Aksesoris", AssetStatus.TERSEDIA)
            ));
        }
    }
}
