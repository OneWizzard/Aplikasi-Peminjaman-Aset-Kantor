# Peminjaman Aset Kantor

Aplikasi web sederhana untuk mengajukan dan menyetujui peminjaman aset kantor (laptop, proyektor, kamera, dan perlengkapan lain). Dibangun dengan React, Spring Boot (Java 17), dan MySQL.

## Yang dibutuhkan

Pilih salah satu cara di bawah ini:

- Pakai Docker: cukup siapkan Docker Desktop.
- Pakai lokal manual: Java JDK 17+, Node.js 18+ (beserta npm), dan MySQL 8+ (bisa lewat Laragon atau instalasi MySQL biasa).

## Menjalankan dengan Docker

Pastikan Docker Desktop sudah menyala, lalu jalankan perintah ini dari folder utama proyek:

```powershell
docker compose up --build
```

Tunggu sampai MySQL, backend, dan frontend selesai jalan. Setelah itu buka `http://localhost:5173` di browser. Backend API aktif di `http://localhost:8080`, dan MySQL di `localhost:3306` dengan database `peminjaman_aset` (user `root`, password kosong).

Kalau kamu cuma mau menjalankan MySQL lewat Docker lalu menyalakan backend dan frontend sendiri:

```powershell
docker compose up -d mysql
```

Untuk mematikan container:

```powershell
docker compose down
```

Tambahkan `-v` di belakang perintah kalau mau sekalian mengosongkan isi database MySQL.

## Menjalankan manual di lokal

### 1. Siapkan database MySQL

Jika memakai Laragon, klik Start All saja. Setting bawaan Laragon (user `root`, password kosong, port `3306`) sudah langsung cocok. Database `peminjaman_aset` dan tabelnya akan dibuat otomatis saat backend pertama kali menyala.

Kalau username atau password MySQL di komputermu berbeda, ubah di [application.properties](backend/src/main/resources/application.properties):

```properties
spring.datasource.url=jdbc:mysql://localhost:3306/peminjaman_aset?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=Asia/Jakarta
spring.datasource.username=root
spring.datasource.password=password_mysql_kamu
```

### 2. Jalankan backend

Buka terminal di folder `backend`, lalu jalankan:

```powershell
cd backend
.\gradlew.bat bootRun
```

Di macOS atau Linux, pakai `./gradlew bootRun`. Backend akan berjalan di `http://localhost:8080`.

Kalau mau langsung mencoba tanpa menyalakan MySQL, jalankan dengan profil H2 (data disimpan di memori dan akan hilang saat server dimatikan):

```powershell
.\gradlew.bat bootRun --args="--spring.profiles.active=h2"
```

### 3. Jalankan frontend

Buka terminal baru di folder `frontend`:

```powershell
cd frontend
npm install
npm run dev
```

Setelah itu buka `http://localhost:5173`.

## Akun login

Tiga akun di bawah ini beserta 6 contoh aset kantor otomatis dibuat saat backend pertama kali jalan di database kosong:

| Role | Nama | Username | Password |
| --- | --- | --- | --- |
| Admin | Administrator | `admin` | `admin123` |
| User | Anindita | `user1` | `user123` |
| User | Freyana | `user2` | `user123` |

Di halaman login juga tersedia dropdown "Akun demo" untuk mengisi username dan password secara cepat. Setelah itu tinggal klik tombol Masuk.

Beberapa catatan soal sesi login:

- Admin hanya bisa mengakses halaman `/admin`, dan User hanya bisa mengakses halaman `/user`.
- Sesi login berlaku 30 menit. Setelah habis atau jika server backend di-restart, kamu akan otomatis diminta login ulang.
- Kalau database MySQL sebelumnya sudah pernah terisi akun lama, hapus volume dulu dengan `docker compose down -v` lalu jalankan ulang supaya akun `admin`, `user1`, dan `user2` dibuat dari awal.

## Menjalankan test

Integration test backend memakai database H2 di memori, jadi bisa dijalankan tanpa MySQL:

```powershell
cd backend
.\gradlew.bat test
```

Untuk build produksi, jalankan `.\gradlew.bat bootJar` di folder `backend`, atau `npm run build` di folder `frontend`.
