import os
from pathlib import Path
import cv2
import numpy as np
import json
from datetime import datetime
from fastapi import APIRouter, UploadFile, File, Form, Depends
from pydantic import BaseModel
from typing import List, Dict, Any
from ultralytics import YOLO
from groq import Groq
from database import history_collection
from security import get_current_user
from dotenv import load_dotenv

load_dotenv()

router = APIRouter(tags=["Detection & History"])

GROQ_API_KEY = os.getenv("SECRET_GROQ_API") or os.getenv("GROQ_API_KEY")
client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None

# Danh sách model Groq ưu tiên thử lần lượt để tránh lỗi 404
CANDIDATE_MODELS = [
    os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"),
    "openai/gpt-oss-20b",
    "qwen/qwen3.8-27b",
    "llama-3.3-70b-versatile",
    "llama-3.1-8b-instant"
]

# Từ điển Việt hóa 65 nhãn nguyên liệu YOLOv8
VI_NAMES = {
    "Apple": "Táo", "Avocado": "Bơ", "Banana": "Chuối", "Basil": "Húng quế", "Beef": "Thịt bò",
    "Beet": "Củ dền", "Bottle_Gourd": "Bầu", "Bread": "Bánh mì", "Broccoli": "Bông cải xanh",
    "Cabbage": "Bắp cải", "Carrot": "Cà rốt", "Cauliflower": "Súp lơ", "Celery": "Cần tây",
    "Chicken": "Thịt gà", "Cucumber": "Dưa leo", "Curry": "Cà ri", "Dill": "Thì là",
    "Egg": "Trứng", "Eggplant": "Cà tím", "Galunggong": "Cá nục", "Garlic": "Tỏi", "Ginger": "Gừng",
    "Indian_Mustard": "Cải bẹ xanh", "Lettuce": "Xà lách", "Milkfish": "Cá măng", "Neem": "Lá sầu đâu",
    "Onion": "Hành tây", "Onion_Leaves": "Hành lá", "Orange": "Cam", "Papaya": "Đu đủ",
    "Peas": "Đậu Hà Lan", "Pork": "Thịt heo", "Potato": "Khoai tây", "Pumpkin": "Bí đỏ",
    "Purple Cabbage": "Bắp cải tím", "Sayote": "Su su", "Spinach": "Rau chân vịt",
    "Tilapia": "Cá rô phi", "Zucchini": "Bí ngòi", "bell_paper": "Ớt chuông", "bitter_melon": "Khổ qua",
    "boal": "Cá bò", "chapila": "Cá trích", "chicken_thighs": "Đùi gà", "chicken_wings": "Cánh gà",
    "deshi puti": "Cá đục", "fish": "Cá tươi", "ilish": "Cá mòi", "kal baush": "Cá mè hoa",
    "koi": "Cá rô đồng", "magur": "Cá trê", "mrigel": "Cá trôi", "pabda": "Cá trèn",
    "pangas": "Cá tra/basa", "peppermint": "Bạc hà", "puti": "Cá diếc", "rui": "Cá rô",
    "shol": "Cá lóc", "shor puti": "Cá mè vinh", "strawberry": "Dâu tây", "taki": "Cá tràu",
    "tara baim": "Cá chạch", "telapiya": "Cá rô phi", "tengra": "Cá ngạnh", "tomato": "Cà chua"
}

def get_recipe_image(name: str) -> str:
    name_lower = name.lower()
    if any(k in name_lower for k in ["bò", "beef"]):
        return "https://images.unsplash.com/photo-1544025162-d76694265947?w=600"
    if any(k in name_lower for k in ["gà", "chicken"]):
        return "https://images.unsplash.com/photo-1532550907401-a500c9a57435?w=600"
    if any(k in name_lower for k in ["heo", "lợn", "pork"]):
        return "https://images.unsplash.com/photo-1544025162-d76694265947?w=600"
    if any(k in name_lower for k in ["cá", "fish", "hải sản"]):
        return "https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?w=600"
    if any(k in name_lower for k in ["trứng", "egg"]):
        return "https://images.unsplash.com/photo-1525351484163-7529414344d8?w=600"
    if any(k in name_lower for k in ["canh", "soup", "súp"]):
        return "https://images.unsplash.com/photo-1547592166-23ac45744acd?w=600"
    if any(k in name_lower for k in ["xào", "chiên", "stir"]):
        return "https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600"
    if any(k in name_lower for k in ["chay", "salad", "rau"]):
        return "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600"
    return "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600"

BASE_DIR = Path(__file__).resolve().parent.parent
MODEL_PATH = BASE_DIR / "model" / "best.pt"
model_file = str(MODEL_PATH) if MODEL_PATH.exists() else str(BASE_DIR / "yolov8n.pt")
model = YOLO(model_file)

class SaveHistoryRequest(BaseModel):
    input_data: Dict[str, Any]
    detected_ingredients: List[str]
    selected_recipe: Dict[str, Any]

@router.post("/detect-ingredients")
async def detect_ingredients(
    file: UploadFile = File(...), 
    data: str = Form(...),
    current_user: dict = Depends(get_current_user)
):
    meal_time = None
    diet_modes = []
    allergens = []
    
    if data:
        try:
            parsed_data = json.loads(data)
            meal_time = parsed_data.get("mealTime")
            diet_modes = parsed_data.get("dietModes", [])
            allergens = parsed_data.get("allergens", [])
        except json.JSONDecodeError:
            return {"error": "Dữ liệu JSON không hợp lệ"}
        
    contents = await file.read()
    np_img = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(np_img, cv2.IMREAD_COLOR)
    
    if img is None:
        return {"error": "Không thể giải mã hình ảnh tải lên."}
    
    img_h, img_w = img.shape[:2]
    
    # Hạ ngưỡng conf xuống 0.25 để nhận diện nhạy hơn
    results = model(img, conf=0.25)
    
    boxes_data = []
    detected_map = {}
    box_counter = 0

    for r in results:
        for box in r.boxes:
            box_counter += 1
            cls_id = int(box.cls[0])
            conf_val = float(box.conf[0])
            name = model.names[cls_id]
            xyxy = box.xyxy[0].tolist() # [x1, y1, x2, y2]
            
            # Tính phần trăm tọa độ tương đối (0% - 100%) để Frontend vẽ đè cực chuẩn
            x_pct = round((xyxy[0] / img_w) * 100, 2)
            y_pct = round((xyxy[1] / img_h) * 100, 2)
            w_pct = round(((xyxy[2] - xyxy[0]) / img_w) * 100, 2)
            h_pct = round(((xyxy[3] - xyxy[1]) / img_h) * 100, 2)

            vi = VI_NAMES.get(name, name)
            display_label = f"{vi} ({name})" if vi != name else vi

            boxes_data.append({
                "id": f"box_{box_counter}",
                "name": display_label,
                "raw": name,
                "confidence": round(conf_val * 100, 1),
                "rect": {
                    "x": x_pct,
                    "y": y_pct,
                    "w": w_pct,
                    "h": h_pct
                }
            })

            if name not in detected_map or conf_val > detected_map[name]:
                detected_map[name] = conf_val
                
    details = []
    list_detected = []
    for raw_name, conf in detected_map.items():
        vi = VI_NAMES.get(raw_name, raw_name)
        display_label = f"{vi} ({raw_name})" if vi != raw_name else vi
        details.append({
            "name": display_label,
            "raw": raw_name,
            "confidence": round(conf * 100, 1)
        })
        list_detected.append(f"{vi} ({raw_name})")

    # Trường hợp không nhận diện được nguyên liệu
    if not list_detected:
        suggestions = [{
            "name": "Chưa nhận diện được nguyên liệu",
            "reason": "Mô hình thị giác máy tính chưa phát hiện thấy nguyên liệu thực phẩm rõ nét trong ảnh.",
            "cookingTime": 0,
            "servings": 0,
            "image": "https://images.unsplash.com/photo-1498837167922-ddd27525d352?w=600",
            "available_ingredients": [],
            "missing_ingredients": [],
            "ingredients": [],
            "instructions": ["Vui lòng thử chụp góc gần hơn, đủ ánh sáng hoặc chọn ảnh nguyên liệu tươi (cà rốt, thịt, trứng, rau...) rõ ràng hơn."],
            "nutrition": {"protein": 0, "carbs": 0, "fat": 0}
        }]
        return {
            "ingredients": [],
            "suggestions": suggestions,
            "details": [],
            "boxes": [],
            "image_size": {"width": img_w, "height": img_h}
        }

    allergen_names = []
    for a in allergens:
        if isinstance(a, str): allergen_names.append(a)
        elif isinstance(a, dict) and "name" in a: allergen_names.append(a.get("name"))

    prompt_parts = [
        "BẠN LÀ MỘT BẾP TRƯỞNG CHUYÊN NGHIỆP TẠI VIỆT NAM.",
        f"Danh sách nguyên liệu đã có sẵn từ ảnh: {', '.join(list_detected)}.",
        f"Bữa ăn: {meal_time if meal_time else 'Trưa'}.",
        f"Chế độ ăn: {', '.join(diet_modes) if diet_modes else 'Bình thường'}.",
        f"Chất dị ứng CẤM DÙNG: {', '.join(allergen_names) if allergen_names else 'Không có'}."
    ]

    prompt_parts.append("""
    NHIỆM VỤ:
    1. Đề xuất từ 2 đến 4 món ăn ngon của Việt Nam có thể chế biến dựa trên các nguyên liệu trên.
    2. Phân loại rõ ràng trong công thức:
       - 'available_ingredients': Những nguyên liệu NGƯỜI DÙNG ĐÃ CÓ (lấy từ ảnh).
       - 'missing_ingredients': Những gia vị / nguyên liệu phụ CẦN CHUẨN BỊ THÊM (hành, tỏi, nước mắm, tiêu, dầu ăn...).
    3. BẮT BUỘC trả về duy nhất định dạng JSON theo cấu trúc sau:
    {
        "recipes": [
            {
                "name": "Tên món ăn (Tiếng Việt)",
                "reason": "Giải thích tại sao món này phù hợp và dinh dưỡng",
                "cookingTime": 25,
                "servings": 2,
                "available_ingredients": ["Nguyên liệu đã có 1", "Nguyên liệu đã có 2"],
                "missing_ingredients": ["Gia vị cần thêm 1", "Gia vị cần thêm 2"],
                "ingredients": ["100g cà rốt thái sợi", "200g thịt bò thái mỏng", "tỏi phi, nước mắm vừa đủ"],
                "instructions": ["Bước 1: Sơ chế...", "Bước 2: Nấu..."],
                "nutrition": { "protein": 20, "carbs": 15, "fat": 8 }
            }
        ]
    }
    Lưu ý: CHỈ TRẢ VỀ JSON THUẦN TÚY, KHÔNG VIẾT BẤT KỲ LỜI DẪN NÀO KHÁC.
    """)
    
    final_prompt = "\n".join(prompt_parts)
    suggestions = []

    if client:
        for model_id in CANDIDATE_MODELS:
            try:
                chat_completion = client.chat.completions.create(
                    messages=[
                        {"role": "system", "content": "Bạn là đầu bếp AI xuất sắc. Bạn chỉ phản hồi bằng định dạng JSON thuần túy theo yêu cầu."},
                        {"role": "user", "content": final_prompt}
                    ],
                    model=model_id, 
                    response_format={"type": "json_object"},
                    temperature=0.3
                )
                res_content = chat_completion.choices[0].message.content
                res_data = json.loads(res_content)
                suggestions = res_data.get("recipes", [])
                if suggestions:
                    for s in suggestions:
                        if not s.get("image"):
                            s["image"] = get_recipe_image(s.get("name", ""))
                    break
            except Exception as e:
                print(f"[AI] Model {model_id} thất bại: {e}")
                continue

    # Fallback dự phòng
    if not suggestions:
        first_ing = list_detected[0] if list_detected else "Nguyên liệu"
        suggestions = [{
            "name": f"Món xào dinh dưỡng với {first_ing}",
            "reason": f"Món ăn đơn giản dễ nấu kết hợp từ {first_ing} giúp bổ sung năng lượng nhanh chóng.",
            "cookingTime": 20,
            "servings": 2,
            "image": get_recipe_image(first_ing),
            "available_ingredients": list_detected,
            "missing_ingredients": ["Dầu ăn", "Hành tỏi", "Nước mắm, hạt nêm, tiêu"],
            "ingredients": [f"Nguyên liệu chính: {first_ing}", "Tỏi, hành khô phi thơm", "Gia vị: dầu ăn, hạt nêm, tiêu"],
            "instructions": [
                "Bước 1: Rửa sạch và thái miếng vừa ăn nguyên liệu đã chuẩn bị.",
                "Bước 2: Bắc chảo nóng, phi thơm hành tỏi và cho nguyên liệu vào xào chín tới.",
                "Bước 3: Nêm nếm gia vị vừa khẩu vị, rắc tiêu và thưởng thức nóng."
            ],
            "nutrition": {"protein": 15, "carbs": 10, "fat": 6}
        }]

    return {
        "ingredients": list_detected,
        "suggestions": suggestions,
        "details": details,
        "boxes": boxes_data,
        "image_size": {"width": img_w, "height": img_h}
    }

@router.post("/save-history")
async def save_history(
    request: SaveHistoryRequest,
    current_user: dict = Depends(get_current_user)
):
    user_id_str = str(current_user["_id"])
    history_record = {
        "user_id": user_id_str,
        "username": current_user["username"],
        "timestamp": datetime.utcnow(),
        "input_data": request.input_data,
        "detected_ingredients": request.detected_ingredients,
        "details": [], 
        "suggestions": [request.selected_recipe]
    }
    await history_collection.insert_one(history_record)
    
    cursor = history_collection.find({"user_id": user_id_str}).sort("timestamp", -1)
    all_history = await cursor.to_list(length=100)
    if len(all_history) > 30:
        last_allowed_timestamp = all_history[29]["timestamp"]
        await history_collection.delete_many({
            "user_id": user_id_str,
            "timestamp": {"$lt": last_allowed_timestamp}
        })
    return {"message": "Đã lưu lịch sử thành công."}

@router.get("/my-history")
async def get_my_history(current_user: dict = Depends(get_current_user)):
    cursor = history_collection.find({"user_id": str(current_user["_id"])}).sort("timestamp", -1)
    history_list = await cursor.to_list(length=30) 
    for item in history_list:
        item["_id"] = str(item["_id"])
    return {"history": history_list}

@router.delete("/history/{history_id}")
async def delete_history_item(history_id: str, current_user: dict = Depends(get_current_user)):
    user_id_str = str(current_user["_id"])
    await history_collection.delete_one({"_id": history_id, "user_id": user_id_str})
    return {"message": "Đã xóa bản ghi lịch sử thành công."}

@router.delete("/history")
async def clear_all_history(current_user: dict = Depends(get_current_user)):
    user_id_str = str(current_user["_id"])
    await history_collection.delete_many({"user_id": user_id_str})
    return {"message": "Đã dọn sạch toàn bộ lịch sử."}
