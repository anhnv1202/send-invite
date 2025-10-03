# Wedding Invitation Sender - Tự động gửi thiệp cưới qua Messenger

Công cụ tự động gửi thiệp cưới qua Facebook Messenger sử dụng Puppeteer.

## ⚠️ Lưu ý quan trọng

- **Sử dụng có trách nhiệm**: Tool này chỉ nên dùng để gửi thiệp mời cưới cho bạn bè và người thân
- **Tuân thủ chính sách Facebook**: Không spam, không gửi quá nhiều tin nhắn trong thời gian ngắn
- **Rủi ro tài khoản**: Facebook có thể phát hiện và khóa tài khoản nếu phát hiện hoạt động bất thường
- **Khuyến nghị**: Nên dùng tài khoản phụ, test với số lượng nhỏ trước

## 📋 Yêu cầu

- Node.js phiên bản 18 trở lên
- Tài khoản Facebook
- Thiệp cưới đã chuẩn bị sẵn (ảnh)
- (Optional) Brave Browser - Script tự động phát hiện và sử dụng nếu có cài đặt

## 🚀 Cài đặt

### 1. Cài đặt dependencies

```bash
npm install
```

### 2. Cấu hình file môi trường (Tùy chọn)

Tạo file `.env` nếu muốn tùy chỉnh:

```bash
cp env.example .env
```

Sau đó sửa file `.env`:

```env
DELAY_BETWEEN_MESSAGES=5000
```

**Giải thích các tham số:**
- `DELAY_BETWEEN_MESSAGES`: Thời gian chờ giữa các tin nhắn (milliseconds, mặc định: 5000 = 5 giây)

**Lưu ý:** 
- ✅ **Không cần nhập email/password** - Bạn sẽ đăng nhập thủ công
- ✅ **An toàn hơn** - Không lưu mật khẩu trong file
- ✅ **Tránh bị phát hiện** - Facebook không phát hiện bot đăng nhập
- ✅ **Hỗ trợ 2FA** - Có thể xác thực 2 lớp bình thường

### 3. Chuẩn bị danh sách người nhận

Sửa file `recipients.json`:

```json
[
  {
    "name": "anh Dũng",
    "conversationId": "25022142577430517",
    "personalImagePath": "images/rieng/anh-dung.jpg"
  },
  {
    "name": "chị Hương",
    "conversationId": "8234567890123456",
    "personalImagePath": "images/rieng/chi-huong.jpg"
  },
  {
    "name": "bạn Minh",
    "conversationId": "1234567890987654",
    "personalImagePath": "images/rieng/ban-minh.jpg"
  }
]
```

**Giải thích các trường:**
- `name`: Xưng hô + Tên người nhận (VD: "anh Dũng", "chị Hoa", "bạn Nam")
  - Tên này sẽ được chèn vào tin nhắn để cá nhân hóa: "Chào {{NAME}}"
  - Nên viết đầy đủ xưng hô cho trang trọng
  
- `conversationId`: ID của cuộc hội thoại trên Messenger ⭐ **QUAN TRỌNG**
  - **Cách lấy ID**: 
    1. Mở Messenger trên trình duyệt
    2. Click vào conversation với người đó
    3. Xem URL trên thanh địa chỉ, có dạng:
       - `https://www.facebook.com/messages/e2ee/t/25022142577430517`
       - `https://www.messenger.com/t/25022142577430517`
    4. Số `25022142577430517` chính là `conversationId`
  - **Ưu điểm**: Gửi thẳng vào conversation, nhanh và chính xác 100%
  - **Không cần search**: Không còn lo nhầm người nữa!
  
- `personalImagePath`: Đường dẫn đến ảnh thiệp riêng có tên viết tay cho người đó

### 4. Lấy Conversation ID (Quan trọng!)

**Cách lấy Conversation ID từ Messenger:**

1. **Mở Messenger trên trình duyệt** (Chrome, Edge, Firefox...)
   - Truy cập: https://www.messenger.com/ hoặc https://www.facebook.com/messages/

2. **Click vào conversation** với người bạn muốn gửi

3. **Copy URL** từ thanh địa chỉ:
   ```
   https://www.facebook.com/messages/e2ee/t/25022142577430517
   ```
   hoặc
   ```
   https://www.messenger.com/t/25022142577430517
   ```

4. **Lấy số ID** phía sau `/t/`:
   ```
   25022142577430517  ← Đây là conversationId
   ```

5. **Dán vào file `recipients.json`**:
   ```json
   {
     "name": "anh Dũng",
     "conversationId": "25022142577430517",
     "personalImagePath": "images/rieng/anh-dung.jpg"
   }
   ```

**📌 Lưu ý:**
- ✅ **Chính xác 100%** - Không lo nhầm người
- ✅ **Nhanh hơn** - Không cần search
- ✅ **Đơn giản hơn** - Chỉ cần copy URL

### 5. Chuẩn bị ảnh

Đặt các ảnh vào đúng vị trí:
- Ảnh chung: `images/photo_2025-10-03_11-33-56.jpg` (đã có sẵn)
- Ảnh riêng: Đặt trong thư mục `images/rieng/` với tên tương ứng

## 📝 Cấu trúc thư mục

```
.
├── index.js                      # File chính
├── package.json                  # Dependencies
├── recipients.json               # Danh sách người nhận
├── .env                          # Cấu hình (cần tạo)
├── env.example                   # Mẫu cấu hình
├── images/
│   ├── photo_2025-10-03_11-33-56.jpg  # Ảnh thiệp chung
│   └── rieng/
│       ├── nguyen-van-a.jpg      # Ảnh thiệp riêng cho từng người
│       └── tran-thi-b.jpg
└── user_data/                    # Thư mục lưu session (tự động tạo)
```

## ▶️ Chạy chương trình

```bash
npm start
```

### 📝 Quy trình khi chạy:

**Lần đầu tiên (chưa có session):**
1. **Script khởi động** - Mở trình duyệt Chrome
2. **Đăng nhập thủ công**:
   - Cửa sổ browser sẽ mở ra trang Messenger
   - Script phát hiện chưa đăng nhập → Yêu cầu bạn đăng nhập
   - Đăng nhập Facebook như bình thường
   - Xác thực 2FA nếu có
   - Đợi đến khi thấy trang chat
3. **Nhấn Enter** - Quay lại terminal, nhấn Enter để tiếp tục
4. **Tự động gửi** - Script sẽ tự động gửi tin nhắn cho từng người

**Lần thứ 2, 3, 4... (đã có session):**
1. **Script khởi động** - Mở trình duyệt Chrome
2. **Tự động đăng nhập** ⚡:
   - Script phát hiện đã có session
   - Tự động vào Messenger (không cần nhấn Enter!)
   - Hiển thị: `✓ Already logged in! Session found.`
3. **Tự động gửi** - Gửi tin nhắn luôn, không cần thao tác gì!

### 💡 Lưu ý quan trọng:

- ⚠️ **Không đóng cửa sổ browser** khi script đang chạy
- ✅ **Browser sẽ KHÔNG tự động đóng** sau khi chạy xong
- ✅ Bạn có thể:
  - Kiểm tra tin nhắn đã gửi
  - Tiếp tục dùng Messenger thủ công
  - Đóng browser khi muốn
- ✅ Session được lưu trong thư mục `user_data/`
- ✅ **Chỉ cần đăng nhập 1 lần duy nhất** - Lần sau chạy tự động luôn!
- ✅ Có thể dừng script bằng `Ctrl+C` (browser vẫn mở)

## 🔧 Tùy chỉnh nội dung tin nhắn

Mở file `index.js` và tìm đến phần `CONFIG`:

```javascript
const CONFIG = {
  // ...
  message: `Chào {{NAME}},\n\nGia đình em sắp tới có tin vui, ngày 12/10 (Chủ nhật) gia đình em tổ chức lễ thành hôn. Em xin trân trọng mời {{NAME}} bớt chút thời gian tới chung vui cùng gia đình em nha ạ.\n\nThông tin chi tiết: {{LINK}}`
};
```

**Biến động (variables):**
- `{{NAME}}` - Tự động thay thế bằng tên người nhận từ file `recipients.json`
- `{{LINK}}` - Tự động thay thế bằng link thiệp cưới online

**Ví dụ:** Nếu `name: "anh Dũng"` thì tin nhắn sẽ thành:
```
Chào anh Dũng,

Gia đình em sắp tới có tin vui, ngày 12/10 (Chủ nhật) gia đình em tổ chức lễ thành hôn. Em xin trân trọng mời anh Dũng bớt chút thời gian tới chung vui cùng gia đình em nha ạ.

Thông tin chi tiết: https://weddinginvites.cersc.site/
```

## 📊 Luồng hoạt động

1. **Đăng nhập Facebook**: Tự động đăng nhập vào Facebook
2. **Chuyển đến Messenger**: Điều hướng đến messenger.com
3. **Xử lý từng người nhận**:
   - Mở conversation với người nhận
   - Gửi ảnh thiệp chung
   - Gửi ảnh thiệp riêng (có tên viết tay)
   - Gửi tin nhắn kèm link
   - Chờ delay trước khi gửi người tiếp theo
4. **Hoàn thành**: Log kết quả

## 🛡️ Bảo mật

- File `.env` đã được thêm vào `.gitignore` để tránh commit lên git
- Thư mục `user_data/` lưu session để không phải đăng nhập lại nhiều lần
- **KHÔNG BAO GIỜ** chia sẻ file `.env` hoặc `user_data/` cho người khác

## 🐛 Xử lý lỗi thường gặp

### 1. "Could not find search input"
- **Nguyên nhân**: Facebook thay đổi giao diện Messenger
- **Giải pháp**: Đợi cập nhật code hoặc thử lại sau vài phút

### 2. "Image not found"
- **Nguyên nhân**: Đường dẫn ảnh sai hoặc file không tồn tại
- **Giải pháp**: 
  - Kiểm tra lại đường dẫn trong `recipients.json`
  - Đảm bảo file ảnh tồn tại ở đúng vị trí
  - Sử dụng đường dẫn tương đối (VD: `images/rieng/ten-file.jpg`)

### 3. Đăng nhập không thành công
- **Nguyên nhân**: Lỗi mạng hoặc Facebook checkpoint
- **Giải pháp**: 
  - Đăng nhập thủ công khi script yêu cầu
  - Xác thực 2FA nếu có
  - Chờ đến khi thấy trang chat rồi mới nhấn Enter

### 4. Tin nhắn không được gửi
- **Nguyên nhân**: Facebook thay đổi giao diện hoặc chặn gửi tin
- **Giải pháp**: 
  - Kiểm tra xem có thể gửi tin thủ công không
  - Giảm tốc độ gửi bằng cách tăng `DELAY_BETWEEN_MESSAGES`
  - Thử lại sau vài giờ

### 5. Session hết hạn hoặc vẫn bị yêu cầu đăng nhập lại
- **Nguyên nhân**: 
  - Session đã lâu không dùng hoặc Facebook đăng xuất
  - Thư mục `user_data/` bị lỗi hoặc quyền truy cập
- **Giải pháp**: 
  - Xóa thư mục `user_data/` và tất cả nội dung bên trong
  - Chạy lại `npm start` và đăng nhập mới
  - Đảm bảo script có quyền ghi file vào thư mục hiện tại

**Cách xóa `user_data/`:**
```bash
# Windows (Command Prompt)
rmdir /s /q user_data

# Windows (PowerShell)
Remove-Item -Recurse -Force user_data

# Linux/Mac
rm -rf user_data
```

## 💡 Tips

1. **Test với số lượng nhỏ**: Thử với 2-3 người trước khi gửi hàng loạt
2. **Browser không tự đóng**: Sau khi script chạy xong, browser sẽ vẫn mở để bạn kiểm tra
3. **Kiểm tra kết quả ngay**: Xem lại conversation để đảm bảo ảnh và tin nhắn đã gửi đúng
4. **Tăng delay nếu cần**: Sửa `DELAY_BETWEEN_MESSAGES` trong `.env` lên 10000-15000 (10-15 giây)
5. **Giữ session**: Không xóa thư mục `user_data/` để không phải đăng nhập lại
6. **Backup dữ liệu**: Sao lưu file `recipients.json` và thư mục `images/`
7. **Chạy vào giờ thấp điểm**: Nên chạy vào lúc Facebook ít người dùng để tránh bị giới hạn
8. **Chuẩn bị trước**: Đặt tên file ảnh cho dễ quản lý (VD: `anh-nam.jpg`, `chi-lan.jpg`)
9. **Đóng browser thủ công**: Sau khi kiểm tra xong, đóng browser để kết thúc hoàn toàn

## 📞 Hỗ trợ

Nếu gặp vấn đề:
1. **Kiểm tra log** - Xem thông báo lỗi trong terminal
2. **Quan sát browser** - Xem browser đang làm gì khi lỗi xảy ra
3. **Tăng delay** - Tăng `DELAY_BETWEEN_MESSAGES` nếu gửi quá nhanh
4. **Xóa session** - Xóa `user_data/` và đăng nhập lại
5. **Test thủ công** - Thử gửi tin nhắn thủ công trên Messenger trước

## ⚖️ Disclaimer

Tool này chỉ nhằm mục đích hỗ trợ gửi thiệp cưới cho bạn bè người thân. Người dùng chịu hoàn toàn trách nhiệm về việc sử dụng tool này. Tác giả không chịu trách nhiệm về bất kỳ hậu quả nào phát sinh từ việc sử dụng tool.

## 📄 License

MIT License - Sử dụng tự do nhưng có trách nhiệm!

