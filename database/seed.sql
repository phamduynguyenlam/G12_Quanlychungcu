USE bluemoon;

SET NAMES utf8mb4;

-- Seed demo data for quick dev/test

INSERT IGNORE INTO apartments (id, apartment_number, building, floor, area, status) VALUES
  (1, 'A101', 'A', '1', 75.50, 'OCCUPIED'),
  (2, 'B205', 'B', '2', 90.00, 'OCCUPIED'),
  (3, 'C501', 'C', '5', 120.50, 'VACANT');

INSERT IGNORE INTO residents (id, apartment_id, full_name, date_of_birth, gender, id_card, phone, email, relationship) VALUES
  (1, 1, 'Nguyễn Văn A', '1985-10-20', 'Nam', '012345678901', '0905123456', 'vana@example.com', 'CHU_HO'),
  (2, 1, 'Trần Thị B', '1988-05-15', 'Nữ', '012345678902', '0905123457', 'thib@example.com', 'VO_CHONG'),
  (3, 2, 'Lê Văn C', '1990-01-01', 'Nam', '012345678903', '0905123458', 'vanc@example.com', 'CHU_HO');

INSERT IGNORE INTO fees (id, apartment_id, name, description, amount, type, due_date, paid) VALUES
  (1, 1, 'Phí quản lý tháng 05/2026', NULL, 500000, NULL, '2026-05-15', FALSE),
  (2, 2, 'Phí quản lý tháng 05/2026', NULL, 650000, NULL, '2026-05-15', FALSE);

