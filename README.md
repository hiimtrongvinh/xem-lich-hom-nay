# Xem Lịch Hôm Nay — Lịch Vạn Niên

Ứng dụng web tra cứu **Lịch Vạn Niên**, **Âm lịch Việt Nam**, **Can Chi**, **Tiết khí** và **Đổi ngày Âm – Dương** được xây dựng bằng **Nuxt 4**, **Vue 3** và **TailwindCSS**, tối ưu hóa triển khai tĩnh (SSG) trên GitHub Pages.

- **Live Demo:** https://hiimtrongvinh.github.io/xem-lich-hom-nay/
- **Tác giả:** [@hiimtrongvinh](https://github.com/hiimtrongvinh/)
- **Giấy phép:** [Apache-2.0](./LICENSE)

---

## Tính năng chính

- **Trang chủ (`/`)**: Xem nhanh thông tin ngày hôm nay (Dương lịch, Âm lịch, Can Chi, Giờ Hoàng Đạo), lịch tháng trực quan, công cụ đổi ngày nhanh và đếm ngược các ngày lễ / sự kiện sắp tới.
- **Sự kiện cá nhân (`localStorage`)**: Thêm, sửa, xóa sự kiện cá nhân (sinh nhật, ngày giỗ, nhắc việc) theo Dương lịch hoặc Âm lịch; hỗ trợ lặp lại hàng năm (tự động xử lý tháng thiếu 29 ngày và ngày 29/02 năm nhuận) và đồng bộ đếm ngược.
- **Lịch tháng (`/thang/[month]`)**: Tổng hợp lịch Âm – Dương theo tháng, ngày Hoàng Đạo / Hắc Đạo và đánh dấu các ngày lễ, sự kiện nổi bật.
- **Chi tiết ngày (`/ngay/[date]`)**: Tra cứu thông tin chi tiết và luận giải theo từng ngày cụ thể.
- **Đổi ngày Âm – Dương (`/doi-ngay-am-duong`)**: Quy đổi hai chiều giữa Dương lịch và Âm lịch (hỗ trợ tháng nhuận và nhận diện tháng thiếu 29 ngày).
- **Cẩm nang (`/cam-nang`)**: Giao diện tổng hợp kiến thức lịch pháp, phong thủy và phong tục truyền thống *(đang hoàn thiện dữ liệu bài viết tĩnh)*.
- **Light / Dark Mode**: Chuyển đổi giao diện sáng/tối mượt mà với TailwindCSS (`darkMode: 'class'`).

---

## Công nghệ sử dụng

- **Framework:** [Nuxt 4](https://nuxt.com/) (`^4.4.8`) & [Vue 3](https://vuejs.org/) (`^3.5.39`)
- **Styling:** [TailwindCSS](https://tailwindcss.com/) (`@nuxtjs/tailwindcss`)
- **Routing:** Nuxt File-based Routing (bao gồm dynamic routes `/ngay/[date]`, `/thang/[month]`)
- **CI/CD & Hosting:** GitHub Actions + GitHub Pages (`.github/workflows/deploy.yml`)

---

## Cấu trúc thư mục

```text
├── .github/workflows/
│   └── deploy.yml              # Workflow tự động build & deploy lên GitHub Pages
├── app/
│   ├── assets/css/
│   │   └── main.css            # Global styles & Tailwind directives
│   ├── components/
│   │   ├── CalendarBlock.vue   # Block hiển thị thông tin lịch ngày & sự kiện cá nhân
│   │   ├── CalendarGrid.vue    # Lưới lịch tháng Âm - Dương
│   │   ├── CustomSelect.vue    # Dropdown chọn ngày/tháng/năm đồng bộ theme
│   │   └── EventModal.vue      # Modal thêm / sửa sự kiện cá nhân
│   ├── composables/
│   │   └── usePersonalEvents.js # Quản lý sự kiện cá nhân (localStorage & lặp hàng năm)
│   ├── pages/
│   │   ├── index.vue           # Trang chủ
│   │   ├── doi-ngay-am-duong.vue
│   │   ├── cam-nang.vue
│   │   ├── ngay/[date].vue     # Chi tiết theo ngày
│   │   └── thang/[month].vue   # Chi tiết theo tháng
│   ├── utils/
│   │   ├── lunar.js            # Thuật toán chuyển đổi Âm - Dương lịch
│   │   ├── lunarAstrology.js   # Tính Can Chi, Giờ Hoàng Đạo
│   │   ├── lunarHolidays.js    # Danh sách ngày lễ Dương lịch & Âm lịch
│   │   └── lunarSolarTerms.js  # Tính 24 Tiết khí
│   └── app.vue                 # Root layout (Header, Navigation, Theme Toggle, Footer)
├── public/
│   ├── favicon.ico
│   └── robots.txt
├── nuxt.config.ts
├── tailwind.config.js
└── package.json
```

---

## Cài đặt và chạy local

Yêu cầu **Node.js >= 20**.

```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy môi trường development (http://localhost:3000/xem-lich-hom-nay/)
npm run dev

# 3. Build static site (output tại .output/public)
npm run generate

# 4. Xem trước bản build production
npm run preview
```

---

## Tham khảo & Ghi nhận

- Thuật toán tính Âm lịch Việt Nam trong `app/utils/lunar.js` được tham khảo từ công trình của **Hồ Ngọc Đức** và công thức thiên văn của **Claus Tøndering**.
