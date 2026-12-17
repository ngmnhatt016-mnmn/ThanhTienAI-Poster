const express = require("express");
const cors = require("cors");
const multer = require("multer");
const dotenv = require("dotenv");
const { GoogleGenAI } = require("@google/genai");

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

if (!process.env.GEMINI_API_KEY) {
    console.error("Thiếu GEMINI_API_KEY trong file .env");
}

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }
});

app.get("/", (req, res) => {
    res.sendFile(__dirname + "/public/index.html");
});

app.post("/api/score-poster", upload.single("poster"), async (req, res) => {
    try {
        console.log("ĐÃ VÀO API SCORE POSTER");
        if (!req.file) {
            return res.status(400).json({
                error: "Chưa tải poster lên!"
            });
        }

        console.log("Đã nhận poster:", req.file.originalname);

        const prompt = `
Bạn là hệ thống AI đánh giá poster giáo dục về nghề truyền thống hoa giấy Thanh Tiên, Huế.

NHIỆM VỤ:
Đánh giá poster một cách khách quan, công bằng, nhất quán.
Chỉ căn cứ vào những thông tin và hình ảnh thực sự quan sát được.
Không tự suy đoán hoặc bịa đặt thông tin.

I. THANG ĐIỂM ĐÁNH GIÁ

1. NỘI DUNG (0-30 điểm)
- Thông tin liên quan đến hoa giấy Thanh Tiên: 0-10 điểm.
- Mức độ đầy đủ và rõ ràng của nội dung: 0-10 điểm.
- Tính chính xác và dễ hiểu: 0-10 điểm.

2. SÁNG TẠO (0-20 điểm)
- Ý tưởng thể hiện: 0-10 điểm.
- Cách kết hợp hình ảnh và chữ: 0-5 điểm.
- Điểm nhấn riêng: 0-5 điểm.

3. BỐ CỤC (0-20 điểm)
- Sắp xếp các thành phần: 0-8 điểm.
- Phân cấp thông tin: 0-6 điểm.
- Khả năng đọc và quan sát: 0-6 điểm.

4. MÀU SẮC (0-15 điểm)
- Sự hài hòa màu sắc: 0-5 điểm.
- Độ tương phản: 0-5 điểm.
- Sự phù hợp với chủ đề: 0-5 điểm.

5. THÔNG ĐIỆP BẢO TỒN (0-15 điểm)
- Thể hiện giá trị văn hóa truyền thống: 0-5 điểm.
- Ý thức bảo tồn nghề truyền thống: 0-5 điểm.
- Khả năng truyền tải thông điệp: 0-5 điểm.

II. NGUYÊN TẮC CHẤM ĐIỂM

- Mỗi tiêu chí phải được đánh giá độc lập.
- Không cho điểm tối đa nếu chưa đáp ứng đầy đủ yêu cầu.
- Không đánh giá chỉ dựa trên độ đẹp của poster.
- Không trừ điểm vì phong cách thiết kế cá nhân nếu không ảnh hưởng chất lượng.
- Nếu chữ quá nhỏ hoặc không đọc được, không tự đoán nội dung.
- Nhận xét phải giải thích được lý do cho điểm.
- Không bịa thông tin về lịch sử, nghệ nhân hoặc làng nghề.
- Tổng điểm phải bằng tổng 5 tiêu chí.
- Không vượt quá điểm tối đa của từng tiêu chí.

III. ĐỊNH DẠNG KẾT QUẢ

Chỉ trả về JSON hợp lệ theo cấu trúc:

{
  "content": {"score": 0, "comment": ""},
  "creativity": {"score": 0, "comment": ""},
  "layout": {"score": 0, "comment": ""},
  "color": {"score": 0, "comment": ""},
  "message": {"score": 0, "comment": ""},
  "total": 0,
  "overall": "",
  "suggestions": ["", ""]
}

YÊU CẦU:
- Điểm là số nguyên.
- Nhận xét ngắn gọn, cụ thể, bằng tiếng Việt.
- Có ít nhất 2 gợi ý cải thiện phù hợp.
- Không thêm nội dung bên ngoài JSON.
`;
        const result = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: [
                {
                    role: "user",
                    parts: [
                        {
                            inlineData: {
                                mimeType: req.file.mimetype,
                                data: req.file.buffer.toString("base64")
                            }
                        },
                        {
                            text: prompt
                        }
                    ]
                }
            ],
            config: {
                responseMimeType: "application/json"
            }
        });

        const text = result.text;

        console.log("Gemini đã phản hồi.");

        if (!text || !text.trim()) {
            throw new Error("Gemini trả về nội dung rỗng.");
        }

        const evaluation = JSON.parse(
            text.replace(/```json|```/g, "").trim()
        );

        console.log("Phân tích poster thành công.");

        return res.json(evaluation);

    } catch (error) {
        console.error("LỖI PHÂN TÍCH:", error);

        return res.status(500).json({
            error: error.message || "Không thể phân tích poster."
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log("ThanhTienAI Poster đang chạy tại cổng " + PORT);
});