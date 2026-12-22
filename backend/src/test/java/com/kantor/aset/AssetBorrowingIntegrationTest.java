package com.kantor.aset;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.time.ZoneId;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AssetBorrowingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String login(String username, String password) throws Exception {
        String body = "{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}";
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asText();
    }

    @Test
    void loginGagalJikaPasswordSalah() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"salah\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void aksesEndpointDibatasiSesuaiTokenDanRole() throws Exception {
        String adminToken = login("admin", "admin123");
        String userToken = login("user1", "user123");

        // Tanpa token -> 401
        mockMvc.perform(get("/api/admin/assets"))
                .andExpect(status().isUnauthorized());

        // User akses fitur admin -> 403
        mockMvc.perform(get("/api/admin/assets")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        // Admin akses endpoint khusus user -> 403
        mockMvc.perform(get("/api/user/loans")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        // Logout membuat token tidak valid lagi -> 401
        mockMvc.perform(post("/api/auth/logout")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/user/loans")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminDapatCrudAsetDanCegahKodeDuplikat() throws Exception {
        String adminToken = login("admin", "admin123");

        // Create
        MvcResult created = mockMvc.perform(post("/api/admin/assets")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Tablet iPad Air\",\"assetCode\":\"TBL-999\",\"category\":\"Tablet\",\"status\":\"TERSEDIA\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.assetCode").value("TBL-999"))
                .andReturn();
        long assetId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        // Duplicate code -> 400
        mockMvc.perform(post("/api/admin/assets")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Tablet Lain\",\"assetCode\":\"tbl-999\",\"category\":\"Tablet\",\"status\":\"TERSEDIA\"}"))
                .andExpect(status().isBadRequest());

        // Update
        mockMvc.perform(put("/api/admin/assets/" + assetId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Tablet iPad Air M2\",\"assetCode\":\"TBL-999\",\"category\":\"Tablet\",\"status\":\"TERSEDIA\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Tablet iPad Air M2"));

        // Delete
        mockMvc.perform(delete("/api/admin/assets/" + assetId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());
    }

    @Test
    void alurPeminjamanLengkapDanValidasiBentrokTanggal() throws Exception {
        String adminToken = login("admin", "admin123");
        String budiToken = login("user1", "user123");
        String sitiToken = login("user2", "user123");

        // Buat aset baru khusus pengujian ini
        MvcResult assetRes = mockMvc.perform(post("/api/admin/assets")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Proyektor Test\",\"assetCode\":\"PRJ-TEST\",\"category\":\"Proyektor\",\"status\":\"TERSEDIA\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        long assetId = objectMapper.readTree(assetRes.getResponse().getContentAsString()).get("id").asLong();

        // 0. Tanggal pinjam di masa lalu -> 400
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Jakarta"));
        LocalDate yesterday = today.minusDays(1);
        mockMvc.perform(post("/api/user/loans")
                        .header("Authorization", "Bearer " + budiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetId\":" + assetId + ",\"startDate\":\"" + yesterday + "\",\"endDate\":\"" + yesterday + "\",\"purpose\":\"Presentasi klien\"}"))
                .andExpect(status().isBadRequest());

        // 1. Tanggal kembali lebih awal dari tanggal pinjam -> 400
        mockMvc.perform(post("/api/user/loans")
                        .header("Authorization", "Bearer " + budiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetId\":" + assetId + ",\"startDate\":\"" + today.plusDays(2) + "\",\"endDate\":\"" + today + "\",\"purpose\":\"Presentasi klien\"}"))
                .andExpect(status().isBadRequest());

        // 2. Budi mengajukan peminjaman valid mulai tepat hari ini (today .. today+2)
        MvcResult loanRes = mockMvc.perform(post("/api/user/loans")
                        .header("Authorization", "Bearer " + budiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetId\":" + assetId + ",\"startDate\":\"" + today + "\",\"endDate\":\"" + today.plusDays(2) + "\",\"purpose\":\"Presentasi klien\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("MENUNGGU"))
                .andReturn();
        long budiLoanId = objectMapper.readTree(loanRes.getResponse().getContentAsString()).get("id").asLong();

        // 3. Admin menyetujui pengajuan Budi -> aset menjadi DIPINJAM
        mockMvc.perform(put("/api/admin/loans/" + budiLoanId + "/approve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"adminNote\":\"Ambil di ruang GA\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DISETUJUI"))
                .andExpect(jsonPath("$.adminNote").value("Ambil di ruang GA"));

        // 4. Siti mengajukan tanggal bentrok (today+1 .. today+4) -> 400
        mockMvc.perform(post("/api/user/loans")
                        .header("Authorization", "Bearer " + sitiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetId\":" + assetId + ",\"startDate\":\"" + today.plusDays(1) + "\",\"endDate\":\"" + today.plusDays(4) + "\",\"purpose\":\"Workshop tim\"}"))
                .andExpect(status().isBadRequest());

        // 5. Siti mengajukan tanggal tidak bentrok (today+5 .. today+6) -> 201
        MvcResult sitiLoanRes = mockMvc.perform(post("/api/user/loans")
                        .header("Authorization", "Bearer " + sitiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetId\":" + assetId + ",\"startDate\":\"" + today.plusDays(5) + "\",\"endDate\":\"" + today.plusDays(6) + "\",\"purpose\":\"Workshop tim\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        long sitiLoanId = objectMapper.readTree(sitiLoanRes.getResponse().getContentAsString()).get("id").asLong();

        // 6. Admin menolak tanpa catatan -> 400
        mockMvc.perform(put("/api/admin/loans/" + sitiLoanId + "/reject")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"adminNote\":\"   \"}"))
                .andExpect(status().isBadRequest());

        // 7. Admin menolak dengan catatan -> 200 DITOLAK
        mockMvc.perform(put("/api/admin/loans/" + sitiLoanId + "/reject")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"adminNote\":\"Proyektor dijadwalkan servis\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DITOLAK"))
                .andExpect(jsonPath("$.adminNote").value("Proyektor dijadwalkan servis"));

        // 8. Admin menandai aset Budi sudah dikembalikan -> 200 DIKEMBALIKAN & aset kembali TERSEDIA
        mockMvc.perform(put("/api/admin/loans/" + budiLoanId + "/return")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("DIKEMBALIKAN"));

        // 9. Sekarang Siti bisa mengajukan di tanggal today+1 .. today+4 karena sudah dikembalikan
        mockMvc.perform(post("/api/user/loans")
                        .header("Authorization", "Bearer " + sitiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetId\":" + assetId + ",\"startDate\":\"" + today.plusDays(1) + "\",\"endDate\":\"" + today.plusDays(4) + "\",\"purpose\":\"Workshop ulang\"}"))
                .andExpect(status().isCreated());
    }

    @Test
    void cegahHapusAsetAktifDanTolakPersetujuanBentrok() throws Exception {
        String adminToken = login("admin", "admin123");
        String budiToken = login("user1", "user123");
        String sitiToken = login("user2", "user123");

        MvcResult assetRes = mockMvc.perform(post("/api/admin/assets")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Kamera Test\",\"assetCode\":\"KMR-SNAP\",\"category\":\"Kamera\",\"status\":\"TERSEDIA\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        long assetId = objectMapper.readTree(assetRes.getResponse().getContentAsString()).get("id").asLong();

        // Dua pengajuan MENUNGGU pada tanggal bentrok
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Jakarta"));
        MvcResult budiRes = mockMvc.perform(post("/api/user/loans")
                        .header("Authorization", "Bearer " + budiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetId\":" + assetId + ",\"startDate\":\"" + today.plusDays(1) + "\",\"endDate\":\"" + today.plusDays(3) + "\",\"purpose\":\"Liputan acara\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        long budiLoanId = objectMapper.readTree(budiRes.getResponse().getContentAsString()).get("id").asLong();

        MvcResult sitiRes = mockMvc.perform(post("/api/user/loans")
                        .header("Authorization", "Bearer " + sitiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"assetId\":" + assetId + ",\"startDate\":\"" + today.plusDays(2) + "\",\"endDate\":\"" + today.plusDays(4) + "\",\"purpose\":\"Dokumentasi kantor\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        long sitiLoanId = objectMapper.readTree(sitiRes.getResponse().getContentAsString()).get("id").asLong();

        // Aset tidak boleh dihapus saat masih ada pengajuan MENUNGGU
        mockMvc.perform(delete("/api/admin/assets/" + assetId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        // Admin setujui Budi -> tetap tidak boleh dihapus, dan pengajuan Siti yang bentrok tidak boleh disetujui
        mockMvc.perform(put("/api/admin/loans/" + budiLoanId + "/approve")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/admin/assets/" + assetId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/admin/loans/" + sitiLoanId + "/approve")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        // Setelah Siti ditolak & Budi dikembalikan, aset aman dihapus dan snapshot riwayat tetap ada
        mockMvc.perform(put("/api/admin/loans/" + sitiLoanId + "/reject")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"adminNote\":\"Bentrok jadwal\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/admin/loans/" + budiLoanId + "/return")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/admin/assets/" + assetId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/admin/loans")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.assetCode=='KMR-SNAP')].assetName").value(org.hamcrest.Matchers.hasItem("Kamera Test")));
    }
}
