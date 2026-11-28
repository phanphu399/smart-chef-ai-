import os
import json
import unicodedata
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from typing import List
from groq import Groq
from dotenv import load_dotenv
from database import db
from routers.auth import get_current_user

load_dotenv()

router = APIRouter(prefix="/recipe", tags=["Recipe Generator"])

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

meal_plans_collection = db.meal_plans

def normalize_name(text: str) -> str:
    if not text:
        return ""
    decomposed = unicodedata.normalize('NFKD', text.lower())
    without_accents = "".join(c for c in decomposed if not unicodedata.combining(c))
    return without_accents.replace("đ", "d").replace("Đ", "d").strip()

def call_groq_json(prompt: str, system_prompt: str = "Bạn là đầu bếp AI xuất sắc. Chỉ trả lời bằng định dạng JSON thuần túy.") -> dict:
    """Helper gọi Groq API thử lần lượt các model candidate nếu gặp lỗi."""
    if not client:
        raise HTTPException(
            status_code=503,
            detail="Chưa cấu hình API Key Groq AI (SECRET_GROQ_API trong file .env). Vui lòng thêm vào để sử dụng tính năng này."
        )
    
    last_error = None
    for model_id in CANDIDATE_MODELS:
        try:
            chat_completion = client.chat.completions.create(
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": prompt}
                ],
                model=model_id,
                response_format={"type": "json_object"},
                temperature=0.3
            )
            res_content = chat_completion.choices[0].message.content
            return json.loads(res_content)
        except Exception as e:
            print(f"[GROQ] Model {model_id} thất bại: {e}")
            last_error = e
            continue
            
    print(f"[GROQ] Tất cả candidate models đều lỗi: {last_error}")
    raise HTTPException(status_code=500, detail=f"Lỗi AI Server: {last_error}")

class RecipeRequest(BaseModel):
    ingredients: List[str]
    dietModes: List[str] = []
    allergens: List[str] = []

@router.post("/generate")
async def generate_recipes(request: RecipeRequest):
    if not request.ingredients:
        raise HTTPException(status_code=400, detail="Vui lòng nhập ít nhất 1 nguyên liệu.")

    prompt_parts = [f"Dựa trên các nguyên liệu sau: {', '.join(request.ingredients)}."]
    if request.dietModes:
        prompt_parts.append(f"- BẮT BUỘC tuân thủ chế độ ăn: {', '.join(request.dietModes)}.")
    if request.allergens:
        prompt_parts.append(f"- TUYỆT ĐỐI KHÔNG SỬ DỤNG nguyên liệu gây dị ứng: {', '.join(request.allergens)}.")
        
    prompt_parts.append("""
    Hãy nghĩ ra từ 3 đến 5 công thức nấu ăn (tên tiếng Việt) sử dụng các nguyên liệu trên.
    Kết quả BẮT BUỘC là 1 chuỗi JSON theo mẫu sau:
    {
        "recipes": [
            {
                "name": "Tên món",
                "reason": "Lý do phù hợp",
                "cookingTime": 20,
                "ingredients": ["Nguyên liệu 1", "Nguyên liệu 2"],
                "instructions": ["Bước 1", "Bước 2"],
                "nutrition": { "protein": 10, "carbs": 20, "fat": 5 }
            }
        ]
    }
    Lưu ý: CHỈ TRẢ VỀ JSON, KHÔNG GIẢI THÍCH GÌ THÊM.
    """)
    
    final_prompt = "\n".join(prompt_parts)
    res_data = call_groq_json(final_prompt)
    if isinstance(res_data, dict) and "recipes" in res_data:
        recipes = res_data["recipes"]
        # Phân loại nguyên liệu có sẵn vs cần thêm / gia vị
        user_ings = [normalize_name(i) for i in request.ingredients if i.strip()]
        for r in recipes:
            recipe_ings = r.get("ingredients") or []
            avail = []
            missing = []
            for ing in recipe_ings:
                norm = normalize_name(ing)
                if any(cand in norm or norm in cand for cand in user_ings):
                    avail.append(ing)
                else:
                    missing.append(ing)
            r["available_ingredients"] = avail
            r["missing_ingredients"] = missing
        return {"suggestions": recipes}
    return {"suggestions": []}

class SearchRequest(BaseModel):
    query: str

class ChefQARequest(BaseModel):
    recipe_name: str
    question: str
    ingredients: List[str] = []

@router.post("/chef-qa")
async def ask_chef_qa(request: ChefQARequest):
    if not request.question.strip():
        raise HTTPException(status_code=400, detail="Vui lòng nhập câu hỏi cho đầu bếp.")
        
    prompt = f"""
    Người dùng đang nấu món "{request.recipe_name}" với các nguyên liệu: {', '.join(request.ingredients) if request.ingredients else 'nguyên liệu thông thường'}.
    Họ đang có thắc mắc trong bếp: "{request.question}".
    
    Bạn là Đầu Bếp Trưởng chuyên nghiệp, am hiểu ẩm thực Việt Nam và mẹo nấu nướng thực chiến.
    Hãy trả lời thật súc tích (từ 2 đến 4 câu), thực tế, dễ làm theo ngay trong bếp. Đưa ra mẹo thay thế hoặc xử lý thông minh.
    
    BẮT BUỘC trả về định dạng JSON:
    {{
        "answer": "Nội dung trả lời trực diện, thân thiện và chỉ rõ từng bước xử lý",
        "pro_tip": "Một mẹo nhỏ đắt giá của đầu bếp (1 câu)"
    }}
    Lưu ý: CHỈ TRẢ VỀ JSON THUẦN TÚY.
    """
    res = call_groq_json(prompt, system_prompt="Bạn là Bếp Trưởng AI thân thiện, am hiểu mẹo ẩm thực Việt Nam, chỉ trả lời JSON.")
    if isinstance(res, dict) and "answer" in res:
        return res
    return {
        "answer": "Bạn có thể điều chỉnh lửa nhỏ lại và nếm thử từng chút một để cân bằng vị nhé!",
        "pro_tip": "Nấu ăn là nghệ thuật nêm nếm linh hoạt."
    }

@router.post("/search")
async def search_recipe(request: SearchRequest):
    if not request.query.strip():
        raise HTTPException(status_code=400, detail="Vui lòng nhập miêu tả món ăn bạn muốn tìm.")

    prompt = f"""
    Người dùng đang tìm kiếm một món ăn với yêu cầu: "{request.query}". 
    Bạn là một siêu đầu bếp AI. Hãy chọn ra 1 món ăn phù hợp nhất (có thật ở Việt Nam hoặc quốc tế) để giới thiệu cho họ.
    
    Kết quả BẮT BUỘC là JSON theo mẫu:
    {{
        "recipes": [
            {{
                "name": "Tên món ăn hoàn chỉnh",
                "reason": "Giải thích ngắn gọn tại sao món ăn này phù hợp",
                "cookingTime": 30,
                "ingredients": ["Nguyên liệu 1", "Nguyên liệu 2"],
                "instructions": ["Bước 1...", "Bước 2..."],
                "nutrition": {{ "protein": 15, "carbs": 40, "fat": 10 }}
            }}
        ]
    }}
    Lưu ý: CHỈ TRẢ VỀ JSON THUẦN TÚY.
    """
    res_data = call_groq_json(prompt)
    if isinstance(res_data, dict) and "recipes" in res_data:
        return {"suggestions": res_data["recipes"]}
    return {"suggestions": []}

@router.get("/weekly-plan")
async def get_saved_weekly_plan(current_user: dict = Depends(get_current_user)):
    plan_doc = await meal_plans_collection.find_one({"username": current_user["username"]})
    if plan_doc and "plan" in plan_doc:
        return {"weekly_plan": plan_doc["plan"]}
    return {"weekly_plan": None}

@router.post("/weekly-plan")
async def generate_new_weekly_plan(current_user: dict = Depends(get_current_user)):
    diet_modes = current_user.get("diet_modes", [])
    allergens = current_user.get("allergens", [])

    prompt_parts = ["Bạn là chuyên gia dinh dưỡng đẳng cấp. Hãy lập lộ trình ăn uống trong 7 ngày (từ Thứ 2 đến Chủ nhật)."]
    if diet_modes: prompt_parts.append(f"- Bắt buộc tuân thủ chế độ ăn: {', '.join(diet_modes)}.")
    if allergens: prompt_parts.append(f"- Tuyệt đối KHÔNG chứa các chất gây dị ứng sau: {', '.join(allergens)}.")

    prompt_parts.append("""
    Kết quả bắt buộc trả về định dạng JSON thuần túy theo mẫu sau:
    {
        "plan": [
            {
                "day": "Thứ 2",
                "meals": {
                    "breakfast": { "name": "Tên món ăn", "calories": 300 },
                    "lunch": { "name": "Tên món ăn", "calories": 500 },
                    "dinner": { "name": "Tên món ăn", "calories": 400 }
                },
                "daily_total_calories": 1200
            }
        ]
    }
    Lưu ý: Tên món ăn bằng tiếng Việt. CHỈ TRẢ VỀ JSON.
    """)

    final_prompt = "\n".join(prompt_parts)
    res_data = call_groq_json(final_prompt)
    if "plan" in res_data:
        new_plan = res_data["plan"]
        await meal_plans_collection.update_one(
            {"username": current_user["username"]},
            {"$set": {"plan": new_plan}},
            upsert=True
        )
        return {"weekly_plan": new_plan}
    raise HTTPException(status_code=500, detail="AI trả về dữ liệu không đúng định dạng.")
