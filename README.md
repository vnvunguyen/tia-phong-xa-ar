# Tính chất của tia phóng xạ (AR)

Thí nghiệm thực tế ảo tăng cường về tia α, β⁻, β⁺ và γ, dành cho Vật lí 12. Chạy ngay trên trình duyệt, không cần cài ứng dụng, không cần nguồn phóng xạ thật.

**Mở chương trình:** https://vnvunguyen.github.io/tia-phong-xa-ar/

**In thẻ AR:** https://vnvunguyen.github.io/tia-phong-xa-ar/the-ar.html

![Tia phóng xạ lệch trong điện trường](anh-minh-hoa.jpg)

## Sáu thí nghiệm

| Phần | Điều thấy được |
|---|---|
| Điện trường | α và β⁺ lệch về bản âm, β⁻ lệch về bản dương, γ đi thẳng |
| Từ trường | Quỹ đạo tròn, chiều lực Lorentz, nam châm mạnh làm tia β quay ngược |
| Đâm xuyên | Giấy chặn α, nhôm chặn β, chì chỉ làm γ yếu dần |
| Ion hoá | Vệt của từng loại tia trong buồng sương |
| Máy đếm | Số đếm giảm theo bình phương khoảng cách, tác dụng của tấm chì |
| Phân rã | 500 hạt nhân phân rã ngẫu nhiên, chu kì bán rã, không phụ thuộc nhiệt độ |

Mở thẳng một phần bằng cách thêm `#e`, `#b`, `#p`, `#i`, `#c` hoặc `#d` vào cuối địa chỉ, theo thứ tự trong bảng.

## Xem AR

Bấm **Xem AR** rồi chọn:

1. **Đặt lên mặt bàn** (Android có ARCore, trình duyệt Chrome): quét mặt bàn, chạm để đặt mô hình. Nút này chỉ hiện trên máy hỗ trợ.
2. **Camera và thẻ AR** (cả iPhone): hướng camera vào thẻ đã in. Chưa có thẻ, mô hình hiện giữa khung hình và kéo để xoay.

Ở phần **Máy đếm**, bấm **Đo bằng điện thoại** để biến điện thoại thành đầu dò: đưa máy lại gần, ra xa hoặc ra sau tấm chì, số đếm và tiếng tách thay đổi theo. Với thẻ AR, hãy in đúng khổ A4 để khoảng cách đo được chính xác.

Thẻ là ArUco số 1, dùng chung với các bài AR khác. Hình camera chỉ xử lí trên máy, không gửi đi đâu.

## Quy ước của mô hình

- Điện trường, từ trường: quỹ đạo tính theo động lượng tương đối tính, với α 5,5 MeV và β 0,5 MeV, trong chân không. Vùng có trường dài 20 cm.
- Tia α lệch rất ít nên mặc định được phóng đại (3 lần trong điện trường, 20 lần trong từ trường yếu). Trên hình luôn có dòng báo và nút tắt. Bảng số liệu luôn ghi giá trị thật.
- Đâm xuyên: α 5,5 MeV, β có năng lượng tối đa 1,5 MeV, γ 0,662 MeV. Tầm của β và sự hấp thụ dùng công thức thực nghiệm gần đúng. Bề dày tấm chắn vẽ không theo tỉ lệ.
- Buồng sương: độ dài vệt α vẽ đúng tỉ lệ, số giọt sương chỉ để minh hoạ.
- Máy đếm: nguồn là nguồn ảo. Điện thoại không đo phóng xạ thật.
- Phân rã: mỗi chu kì bán rã diễn ra trong 6 giây.

## Chạy trên máy tính

Mở `index.html`, hoặc chạy `node serve.js` rồi vào http://localhost:8080 để dùng được camera. Kiểm tra phần vật lí: `node kiem-tra.js`.

Thư viện đi kèm trong `lib/`: [three.js](https://threejs.org) (MIT) và [js-aruco2](https://github.com/damianofalcioni/js-aruco2); giấy phép nằm cùng thư mục.
