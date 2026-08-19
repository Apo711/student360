# STUDENT360
> “Hồ sơ học sinh · Ghi nhận mỗi ngày · Hiểu từng em”

STUDENT360 là ứng dụng dành riêng cho **Giáo viên** nhằm quản lý hồ sơ học sinh 360°, ghi nhận tiến trình học tập, chuyên cần ngoại lệ, điểm bài tập, sơ đồ chỗ ngồi tương tác và phân tích AI sư phạm chuyên sâu.

---

## 🌟 Tính năng cốt lõi

1. **Tổng quan (Teacher Dashboard):** Thống kê nhanh hôm nay (số tiết dạy, ngoại lệ chuyên cần, lượt phát biểu, ghi nhận, tiến bộ) và các nút thao tác 1-click.
2. **Hồ sơ học sinh 360°:** 
   - Thông tin cơ bản, Mã định danh duy nhất (giữ nguyên số 0 đầu như `00386431`).
   - Gia đình (Cha, Mẹ, số điện thoại, nghề nghiệp).
   - Chăm sóc (sức khỏe, người đưa rước, xe tuyến).
   - Hiểu học sinh (sở thích, tính cách, môn yêu thích, môn học tốt, môn cần hỗ trợ).
   - Mục tiêu học kỳ & năm học.
   - **Timeline 360° theo thời gian thực:** Kết hợp chuyên cần, phát biểu, bị nhắc, tích cực, đồng phục, đồ dùng, nhận xét học tập, điểm phiếu, khoảnh khắc tiến bộ, biện pháp đã thử, liên hệ phụ huynh.
3. **Import Excel thông minh & Chống trùng lặp:**
   - Tự nhận diện đa dạng tên cột (Mã HS, Họ tên, Cha, SĐT cha, Mẹ, SĐT mẹ, ngày sinh...).
   - Bổ sung thông tin nếu trùng mã HS mà không tạo bản ghi mới; giữ nguyên số 0 đầu.
   - Báo cáo chi tiết sau import.
4. **Cập nhật nhanh mã & phụ huynh:** Bảng editable trực tiếp nhiều dòng, lưu tất cả trong 1 click.
5. **Xóa hàng loạt học sinh an toàn:** Chọn nhiều, xác nhận rõ ràng, xóa sạch quan hệ liên đới.
6. **Syllabus FPT & Dạy hôm nay:**
   - Hỗ trợ chuẩn file Syllabus FPT (nhận diện tuần qua merged cells, tự lọc Style Chính khóa).
   - Độc lập theo môn: import môn Toán không làm mất Tiếng Việt.
   - Workflow Dạy hôm nay: Ngày → Môn → Bài → Tiết PPCT → Nhận xét → Lưu tiết.
7. **Ghi nhận nhanh (Quick Workbench):**
   - Tự động lọc "Tiết đã dạy" CHỈ theo ngày được chọn.
   - 5 loại: ✋ Phát biểu, ⚠ Bị nhắc, 🌱 Tích cực, 👕 Đồng phục, 🎒 Đồ dùng.
   - Thao tác siêu tốc: chọn HS → loại → ghi nhận → tự động giữ ngày/tiết và focus tiếp tục.
   - Quản lý & xóa hàng loạt ghi nhận ngay trong ngày.
8. **Điểm danh ngoại lệ (Exception-Only Attendance):**
   - Mặc định không ghi bản ghi = Có mặt đầy đủ. Chỉ ghi nhận khi vắng có phép, vắng không phép, vắng tiết, đi trễ, về sớm.
9. **Khoảnh khắc tiến bộ & Biện pháp đã thử:**
   - Ghi nhận cột mốc phát triển đáng nhớ.
   - Đánh giá hiệu quả biện pháp giáo dục (1-5 sao) để AI học hỏi và tư vấn.
10. **Phiếu bài tập & Nhập điểm cả lớp:**
    - Lưu file PDF local, nhập điểm nhanh theo danh sách học sinh.
11. **Sơ đồ chỗ ngồi (Interactive Seating Map):**
    - Kéo thả (Drag & Drop) trực quan, tự động lưu, xáo trộn (shuffle), reset.
12. **Dashboard Cuối tuần:**
    - Phân tích theo tuần/khoảng ngày, tự động gom nhóm tích cực, cần quan sát, có tiến bộ, chuyên cần lưu ý.
13. **Tìm kiếm thông minh:**
    - Phím tắt `/`, tìm kiếm đa trường và hỗ trợ truy vấn tự nhiên ("ai vắng nhiều", "ai phát biểu nhiều", "ai đang tiến bộ"...).
14. **AI GPT Sư phạm:**
    - Phân tích hồ sơ cá nhân: Bức tranh hiện tại, điểm mạnh, cần hỗ trợ, xu hướng, biện pháp hiệu quả, 3 hành động 1-2 tuần tới, câu khích lệ trực tiếp.
    - AI Chat toàn lớp: Hỗ trợ giáo viên lập kế hoạch, phân nhóm, ưu tiên tuần tới.
    - Bảo vệ quyền riêng tư: Tự động loại bỏ SĐT, sức khỏe, xe tuyến trước khi gửi AI.
15. **Sao lưu & Khôi phục (Backup/Restore):**
    - Xuất và nhập gói ZIP nguyên vẹn gồm SQLite database và toàn bộ file uploads.

---

## 🚀 Khởi động

```bash
# Cài đặt dependencies
npm install

# Khởi động (chạy cả Backend Express + Frontend Vite trên cổng 3000)
npm run dev

# Hoặc trên Windows: Click đúp vào START.bat
```
