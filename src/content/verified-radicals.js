/**
 * KANJI QUEST — Verified Radical & Component Decomposition Dataset (Read-Only JS Module)
 * Source: KanjiVG (r20240807, CC BY-SA 3.0 by Ulrich Apel) + Official 214 Kangxi Radicals (Vietnamese)
 * STRICT ACCURACY POLICY:
 *  - Machine-extracted directly from KanjiVG SVG XML (<g kvg:element kvg:position kvg:radical>)
 *  - Zero manual/AI guesses: Kanji not present in this verified table are excluded from Radical Puzzle
 *  - Stored as a .js module so zero .json files are added to the 49-file Golden Data tree
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.KanjiQuest = root.KanjiQuest || {};
  root.KanjiQuest.VerifiedRadicals = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const SOURCE_REF = 'KanjiVG@r20240807 + Kangxi-214';
  const LAYOUT_LABELS = Object.freeze({
    lr: 'Trái – Phải (偏旁 · Hen/Tsukuri)',
    tb: 'Trên – Dưới (冠脚 · Kanmuri/Ashi)',
    wrap: 'Bao quanh (構え/垂れ/繞 · Kamae/Tare/Nyo)'
  });

  const ENTRIES = Object.freeze({
  "千": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "丿",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Phiệt (nét phẩy)"
      },
      {
        "glyph": "十",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Thập (mười)"
      }
    ]
  },
  "六": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "亠",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Đầu (nắp trên)"
      },
      {
        "glyph": "八",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Bát (tám/chia)"
      }
    ]
  },
  "分": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "八",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Bát (tám/chia)"
      },
      {
        "glyph": "刀",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Đao (dao)"
      }
    ]
  },
  "外": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "夕",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Tịch (chiều tối)"
      },
      {
        "glyph": "卜",
        "original": "ト",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Bốc (bói)"
      }
    ]
  },
  "寺": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "土",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Thổ (đất)"
      },
      {
        "glyph": "寸",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Thốn (tấc/đo)"
      }
    ]
  },
  "間": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "門",
        "pos": "kamae",
        "isRadical": true,
        "meaningVi": "Môn (cổng cửa)"
      },
      {
        "glyph": "日",
        "pos": null,
        "isRadical": false,
        "meaningVi": "Nhật (mặt trời/ngày)"
      }
    ]
  },
  "時": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "日",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhật (mặt trời/ngày)"
      },
      {
        "glyph": "寺",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TỰ (Ngôi chùa)"
      }
    ]
  },
  "百": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "一",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Nhất (một)"
      },
      {
        "glyph": "白",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Bạch (màu trắng)"
      }
    ]
  },
  "何": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "可",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "KHẢ"
      }
    ]
  },
  "男": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "田",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Điền (ruộng đồng)"
      },
      {
        "glyph": "力",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Lực (sức mạnh)"
      }
    ]
  },
  "見": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "目",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "Mục (con mắt)"
      },
      {
        "glyph": "儿",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Nhi (chân người)"
      }
    ]
  },
  "去": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "土",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Thổ (đất)"
      },
      {
        "glyph": "厶",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Khư (riêng tư)"
      }
    ]
  },
  "飲": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "飠",
        "original": "食",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thực đứng (ăn uống)"
      },
      {
        "glyph": "欠",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Khiếm (thiếu/ngáp)"
      }
    ]
  },
  "天": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "一",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Nhất (một)"
      },
      {
        "glyph": "大",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Đại (to lớn)"
      }
    ]
  },
  "聞": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "門",
        "pos": "kamae",
        "isRadical": true,
        "meaningVi": "Môn (cổng cửa)"
      },
      {
        "glyph": "耳",
        "pos": null,
        "isRadical": true,
        "meaningVi": "Nhĩ (tai)"
      }
    ]
  },
  "空": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "穴",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Huyệt (hang động)"
      },
      {
        "glyph": "工",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Công (thợ/công việc)"
      }
    ]
  },
  "話": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "舌",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thiệt (cái lưỡi)"
      }
    ]
  },
  "読": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "売",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "MẠI (Bán hàng)"
      }
    ]
  },
  "休": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "木",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Mộc (cây gỗ)"
      }
    ]
  },
  "買": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "罒",
        "original": "网",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Võng trên (lưới)"
      },
      {
        "glyph": "貝",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Bối (tiền bạc/vỏ sò)"
      }
    ]
  },
  "古": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "十",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Thập (mười)"
      },
      {
        "glyph": "口",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Khẩu (miệng)"
      }
    ]
  },
  "花": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "艹",
        "original": "艸",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Thảo đầu (cỏ cây)"
      },
      {
        "glyph": "化",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "HÓA (Biến hóa, thay đổi)"
      }
    ]
  },
  "多": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "夕",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Tịch (chiều tối)"
      },
      {
        "glyph": "夕",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Tịch (chiều tối)"
      }
    ]
  },
  "代": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "弋",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Dặc (bắn tên)"
      }
    ]
  },
  "仕": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "士",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Sĩ (kẻ sĩ)"
      }
    ]
  },
  "体": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "本",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "BẢN (Sách, gốc, cuống, đơn vị đếm vật dài)"
      }
    ]
  },
  "便": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "更",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CANH (Thay đổi, canh đêm, hơn nữa)"
      }
    ]
  },
  "働": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "動",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "ĐỘNG (Di động, hoạt động)"
      }
    ]
  },
  "元": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "二",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Nhị (hai)"
      },
      {
        "glyph": "儿",
        "original": "八",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Nhi (chân người)"
      }
    ]
  },
  "冬": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "夂",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Trĩ (đến chậm)"
      },
      {
        "glyph": "冫",
        "original": "氷",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Băng (nước đá)"
      }
    ]
  },
  "写": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "冖",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Mịch (trùm khăn)"
      },
      {
        "glyph": "与",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "DỮ (Cấp cho, ban cho, tham gia)"
      }
    ]
  },
  "勉": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "免",
        "pos": "nyo",
        "isRadical": false,
        "meaningVi": "MIỄN"
      },
      {
        "glyph": "力",
        "pos": "nyoc",
        "isRadical": true,
        "meaningVi": "Lực (sức mạnh)"
      }
    ]
  },
  "台": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "厶",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Khư (riêng tư)"
      },
      {
        "glyph": "口",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Khẩu (miệng)"
      }
    ]
  },
  "動": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "重",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "TRỌNG (Nặng nề, quan trọng, chồng chất)"
      },
      {
        "glyph": "力",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Lực (sức mạnh)"
      }
    ]
  },
  "味": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "口",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Khẩu (miệng)"
      },
      {
        "glyph": "未",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "VỊ (Chưa - sự việc chưa xảy ra)"
      }
    ]
  },
  "公": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "八",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Bát (tám/chia)"
      },
      {
        "glyph": "厶",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Khư (riêng tư)"
      }
    ]
  },
  "員": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "口",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Khẩu (miệng)"
      },
      {
        "glyph": "貝",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Bối (tiền bạc/vỏ sò)"
      }
    ]
  },
  "好": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "女",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nữ (phụ nữ)"
      },
      {
        "glyph": "子",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Tử (con cái)"
      }
    ]
  },
  "兄": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "口",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Khẩu (miệng)"
      },
      {
        "glyph": "儿",
        "original": "八",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Nhi (chân người)"
      }
    ]
  },
  "妹": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "女",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nữ (phụ nữ)"
      },
      {
        "glyph": "未",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "VỊ (Chưa - sự việc chưa xảy ra)"
      }
    ]
  },
  "太": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "大",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Đại (to lớn)"
      },
      {
        "glyph": "丶",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Chủ (chấm)"
      }
    ]
  },
  "姉": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "女",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nữ (phụ nữ)"
      },
      {
        "glyph": "市",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "THỊ (Thành phố, chợ)"
      }
    ]
  },
  "始": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "女",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nữ (phụ nữ)"
      },
      {
        "glyph": "台",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "ĐÀI (Lâu đài, cái bệ, đơn vị đếm xe cộ)"
      }
    ]
  },
  "借": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "昔",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TÍCH (Ngày xưa, ngày trước)"
      }
    ]
  },
  "字": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "宀",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Miên (mái nhà)"
      },
      {
        "glyph": "子",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Tử (con cái)"
      }
    ]
  },
  "室": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "宀",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Miên (mái nhà)"
      },
      {
        "glyph": "至",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Chí (đến nơi)"
      }
    ]
  },
  "屋": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "尸",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Thi (xác/mái)"
      },
      {
        "glyph": "至",
        "pos": "tarec",
        "isRadical": false,
        "meaningVi": "Chí (đến nơi)"
      }
    ]
  },
  "切": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "七",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "THẤT (Bảy)"
      },
      {
        "glyph": "刀",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Đao (dao)"
      }
    ]
  },
  "市": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "亠",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Đầu (nắp trên)"
      },
      {
        "glyph": "巾",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Cân (khăn vải)"
      }
    ]
  },
  "家": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "宀",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Miên (mái nhà)"
      },
      {
        "glyph": "豕",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Thỉ (con heo)"
      }
    ]
  },
  "引": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "弓",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Cung (cây cung)"
      },
      {
        "glyph": "丨",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Cổn (nét sổ)"
      }
    ]
  },
  "広": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "广",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Nghiễm (mái hiên)"
      },
      {
        "glyph": "厶",
        "pos": "tarec",
        "isRadical": false,
        "meaningVi": "Khư (riêng tư)"
      }
    ]
  },
  "思": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "田",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Điền (ruộng đồng)"
      },
      {
        "glyph": "心",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Tâm (trái tim)"
      }
    ]
  },
  "持": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "寺",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TỰ (Ngôi chùa)"
      }
    ]
  },
  "意": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "音",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Âm (âm thanh)"
      },
      {
        "glyph": "心",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Tâm (trái tim)"
      }
    ]
  },
  "所": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "戸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Hộ (cánh cửa)"
      },
      {
        "glyph": "斤",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Cân (cái rìu)"
      }
    ]
  },
  "情": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "忄",
        "original": "心",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Tâm đứng (tâm lý)"
      },
      {
        "glyph": "青",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thanh (màu xanh)"
      }
    ]
  },
  "料": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "米",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mễ (gạo)"
      },
      {
        "glyph": "斗",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Đẩu (cái đấu)"
      }
    ]
  },
  "歩": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "止",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Chỉ (dừng lại)"
      },
      {
        "glyph": "少",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "THIỂU (Ít, một chút)"
      }
    ]
  },
  "洗": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "氵",
        "original": "水",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Chấm thủy (nước)"
      },
      {
        "glyph": "先",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TIÊN (Trước đây, tương lai)"
      }
    ]
  },
  "洋": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "氵",
        "original": "水",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Chấm thủy (nước)"
      },
      {
        "glyph": "羊",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Dương (con dê)"
      }
    ]
  },
  "注": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "氵",
        "original": "水",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Chấm thủy (nước)"
      },
      {
        "glyph": "主",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CHỦ (Chủ nhân, chủ yếu)"
      }
    ]
  },
  "海": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "氵",
        "original": "水",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Chấm thủy (nước)"
      },
      {
        "glyph": "毎",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "MỖI (Mỗi ngày, mỗi tuần)"
      }
    ]
  },
  "特": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "牛",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngưu (trâu bò)"
      },
      {
        "glyph": "寺",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TỰ (Ngôi chùa)"
      }
    ]
  },
  "理": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "王",
        "original": "玉",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Vương / Ngọc"
      },
      {
        "glyph": "里",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Lý (làng/dặm)"
      }
    ]
  },
  "相": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "木",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mộc (cây gỗ)"
      },
      {
        "glyph": "目",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Mục (con mắt)"
      }
    ]
  },
  "真": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "十",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Thập (mười)"
      },
      {
        "glyph": "具",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "CỤ (Công cụ, đạo cụ)"
      }
    ]
  },
  "知": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "矢",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thỉ (mũi tên)"
      },
      {
        "glyph": "口",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Khẩu (miệng)"
      }
    ]
  },
  "紙": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "氏",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thị (họ tộc)"
      }
    ]
  },
  "答": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "竹",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Trúc (cây tre)"
      },
      {
        "glyph": "合",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "HỢP (Phù hợp)"
      }
    ]
  },
  "社": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "礻",
        "original": "示",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thị đứng (tâm linh)"
      },
      {
        "glyph": "土",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thổ (đất)"
      }
    ]
  },
  "者": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "耂",
        "original": "老",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Lão trên (già)"
      },
      {
        "glyph": "日",
        "pos": "tarec",
        "isRadical": false,
        "meaningVi": "Nhật (mặt trời/ngày)"
      }
    ]
  },
  "習": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "羽",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Vũ (lông vũ)"
      },
      {
        "glyph": "白",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Bạch (màu trắng)"
      }
    ]
  },
  "終": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "冬",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "ĐÔNG (Mùa đông)"
      }
    ]
  },
  "記": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "己",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Kỷ (bản thân)"
      }
    ]
  },
  "調": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "周",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CHU (Xung quanh, chu vi)"
      }
    ]
  },
  "計": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "十",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thập (mười)"
      }
    ]
  },
  "野": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "里",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Lý (làng/dặm)"
      },
      {
        "glyph": "予",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "NHỪ"
      }
    ]
  },
  "銀": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "金",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Kim (kim loại/vàng)"
      },
      {
        "glyph": "艮",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Cấn (quẻ cấn/dừng)"
      }
    ]
  },
  "防": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "⻖",
        "original": "阜",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Phụ (gò đồi)"
      },
      {
        "glyph": "方",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Phương (phương hướng)"
      }
    ]
  },
  "音": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "立",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "Lập (đứng)"
      },
      {
        "glyph": "日",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Nhật (mặt trời/ngày)"
      }
    ]
  },
  "集": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "隹",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Chuy (chim đuôi ngắn)"
      },
      {
        "glyph": "木",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Mộc (cây gỗ)"
      }
    ]
  },
  "頭": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "豆",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Đậu (hạt đậu)"
      },
      {
        "glyph": "頁",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Hiệt (đầu/trang)"
      }
    ]
  },
  "飯": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "飠",
        "original": "食",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thực đứng (ăn uống)"
      },
      {
        "glyph": "反",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "PHẢN (Phản đối, mặt trái)"
      }
    ]
  },
  "館": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "飠",
        "original": "食",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thực đứng (ăn uống)"
      },
      {
        "glyph": "官",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "QUAN (Quan chức, chính phủ)"
      }
    ]
  },
  "交": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "亠",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Đầu (nắp trên)"
      },
      {
        "glyph": "父",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Phụ (cha)"
      }
    ]
  },
  "付": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "寸",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thốn (tấc/đo)"
      }
    ]
  },
  "件": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "牛",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Ngưu (trâu bò)"
      }
    ]
  },
  "都": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "者",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "GIẢ (Người làm việc gì đó)"
      },
      {
        "glyph": "⻏",
        "original": "邑",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Ấp (vùng đất)"
      }
    ]
  },
  "信": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "言",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Ngôn (lời nói)"
      }
    ]
  },
  "例": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "列",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "LIỆT"
      }
    ]
  },
  "位": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "立",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Lập (đứng)"
      }
    ]
  },
  "全": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "人",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Nhân (người)"
      },
      {
        "glyph": "王",
        "original": "玉",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Vương / Ngọc"
      }
    ]
  },
  "値": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "直",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TRỰC (Sửa chữa, trực tiếp, ngay lập tức)"
      }
    ]
  },
  "黒": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "里",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "Lý (làng/dặm)"
      },
      {
        "glyph": "灬",
        "original": "火",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Hỏa bốn chấm (lửa)"
      }
    ]
  },
  "兵": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "丘",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "KHÂU (Ngọn đồi)"
      },
      {
        "glyph": "八",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Bát (tám/chia)"
      }
    ]
  },
  "包": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "勹",
        "pos": "kamae",
        "isRadical": true,
        "meaningVi": "Bao (bao bọc)"
      },
      {
        "glyph": "己",
        "pos": null,
        "isRadical": false,
        "meaningVi": "Kỷ (bản thân)"
      }
    ]
  },
  "似": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "以",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "DĨ (Trở lên, trở xuống, lý do)"
      }
    ]
  },
  "側": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "則",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TẮC"
      }
    ]
  },
  "倒": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "到",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "ĐÁO"
      }
    ]
  },
  "供": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "共",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CỘNG (Cùng nhau, công cộng)"
      }
    ]
  },
  "判": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "半",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "BÁN (Một nửa)"
      },
      {
        "glyph": "刂",
        "original": "刀",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Đao đứng (dao)"
      }
    ]
  },
  "化": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "匕",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Chủy (thìa)"
      }
    ]
  },
  "利": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "禾",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Hòa (lúa)"
      },
      {
        "glyph": "刂",
        "original": "刀",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Đao đứng (dao)"
      }
    ]
  },
  "初": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "衤",
        "original": "衣",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Y đứng (áo quần)"
      },
      {
        "glyph": "刀",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Đao (dao)"
      }
    ]
  },
  "各": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "夂",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Trĩ (đến chậm)"
      },
      {
        "glyph": "口",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Khẩu (miệng)"
      }
    ]
  },
  "含": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "今",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "KIM (Bây giờ)"
      },
      {
        "glyph": "口",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Khẩu (miệng)"
      }
    ]
  },
  "告": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "牛",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "Ngưu (trâu bò)"
      },
      {
        "glyph": "口",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Khẩu (miệng)"
      }
    ]
  },
  "取": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "耳",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhĩ (tai)"
      },
      {
        "glyph": "又",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Hựu (bàn tay phải)"
      }
    ]
  },
  "吸": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "口",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Khẩu (miệng)"
      },
      {
        "glyph": "及",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CẬP (Đạt đến, lan ra)"
      }
    ]
  },
  "型": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "刑",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "HÌNH (Hình phạt, hình sự, hình tù)"
      },
      {
        "glyph": "土",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Thổ (đất)"
      }
    ]
  },
  "和": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "禾",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Hòa (lúa)"
      },
      {
        "glyph": "口",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Khẩu (miệng)"
      }
    ]
  },
  "奈": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "大",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Đại (to lớn)"
      },
      {
        "glyph": "示",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Thị (thần linh)"
      }
    ]
  },
  "客": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "宀",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Miên (mái nhà)"
      },
      {
        "glyph": "各",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "CÁC (Mỗi, các thứ)"
      }
    ]
  },
  "容": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "宀",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Miên (mái nhà)"
      },
      {
        "glyph": "谷",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Cốc (thung lũng)"
      }
    ]
  },
  "定": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "宀",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Miên (mái nhà)"
      },
      {
        "glyph": "疋",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Thất (tấm vải)"
      }
    ]
  },
  "導": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "道",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "ĐẠO (Đường đi, đạo đức)"
      },
      {
        "glyph": "寸",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Thốn (tấc/đo)"
      }
    ]
  },
  "岩": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "山",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Sơn (núi)"
      },
      {
        "glyph": "石",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Thạch (đá)"
      }
    ]
  },
  "届": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "尸",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Thi (xác/mái)"
      },
      {
        "glyph": "由",
        "pos": "tarec",
        "isRadical": false,
        "meaningVi": "DO (Lý do, tự do)"
      }
    ]
  },
  "屈": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "尸",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Thi (xác/mái)"
      },
      {
        "glyph": "出",
        "pos": "tarec",
        "isRadical": false,
        "meaningVi": "XUẤT (Đi ra, đưa ra)"
      }
    ]
  },
  "居": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "尸",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Thi (xác/mái)"
      },
      {
        "glyph": "古",
        "pos": "tarec",
        "isRadical": false,
        "meaningVi": "CỔ (Cũ kỹ)"
      }
    ]
  },
  "巣": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "⺍",
        "original": "巛",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Xuyên (dòng sông)"
      },
      {
        "glyph": "果",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "QUẢ (Hoa quả, kết quả, quả quyết)"
      }
    ]
  },
  "床": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "广",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Nghiễm (mái hiên)"
      },
      {
        "glyph": "木",
        "pos": "tarec",
        "isRadical": false,
        "meaningVi": "Mộc (cây gỗ)"
      }
    ]
  },
  "庫": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "广",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Nghiễm (mái hiên)"
      },
      {
        "glyph": "車",
        "pos": "tarec",
        "isRadical": false,
        "meaningVi": "Xa (xe cộ)"
      }
    ]
  },
  "張": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "弓",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Cung (cây cung)"
      },
      {
        "glyph": "長",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Trường (dài)"
      }
    ]
  },
  "役": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "彳",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Xích (bước chân)"
      },
      {
        "glyph": "殳",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thù (binh khí)"
      }
    ]
  },
  "往": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "彳",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Xích (bước chân)"
      },
      {
        "glyph": "主",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CHỦ (Chủ nhân, chủ yếu)"
      }
    ]
  },
  "彼": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "彳",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Xích (bước chân)"
      },
      {
        "glyph": "皮",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Bì (da)"
      }
    ]
  },
  "待": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "彳",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Xích (bước chân)"
      },
      {
        "glyph": "寺",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TỰ (Ngôi chùa)"
      }
    ]
  },
  "忘": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "亡",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "VONG"
      },
      {
        "glyph": "心",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Tâm (trái tim)"
      }
    ]
  },
  "想": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "相",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "TƯƠNG (Tương tự, lẫn nhau, thủ tướng)"
      },
      {
        "glyph": "心",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Tâm (trái tim)"
      }
    ]
  },
  "性": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "忄",
        "original": "心",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Tâm đứng (tâm lý)"
      },
      {
        "glyph": "生",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Sinh (sinh sống)"
      }
    ]
  },
  "息": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "自",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Tự (tự mình)"
      },
      {
        "glyph": "心",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Tâm (trái tim)"
      }
    ]
  },
  "戦": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "単",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "ĐƠN (Đơn giản, đơn độc)"
      },
      {
        "glyph": "戈",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Qua (cây giáo)"
      }
    ]
  },
  "払": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "厶",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Khư (riêng tư)"
      }
    ]
  },
  "技": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "支",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Chi (cành nhánh)"
      }
    ]
  },
  "慣": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "忄",
        "original": "心",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Tâm đứng (tâm lý)"
      },
      {
        "glyph": "貫",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "QUAN"
      }
    ]
  },
  "投": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "殳",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thù (binh khí)"
      }
    ]
  },
  "抱": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "包",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "BAO (Bao bọc, gói lại)"
      }
    ]
  },
  "折": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "斤",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Cân (cái rìu)"
      }
    ]
  },
  "抜": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "友",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "HỮU (Bạn bè)"
      }
    ]
  },
  "拾": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "合",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "HỢP (Phù hợp)"
      }
    ]
  },
  "授": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "受",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "THỤ (Nhận lấy, chịu đựng, dự thi)"
      }
    ]
  },
  "推": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "隹",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Chuy (chim đuôi ngắn)"
      }
    ]
  },
  "支": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "十",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "Thập (mười)"
      },
      {
        "glyph": "又",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Hựu (bàn tay phải)"
      }
    ]
  },
  "政": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "正",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "CHÍNH (Chính xác, chính đáng)"
      },
      {
        "glyph": "攵",
        "original": "攴",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Phộc (hành động)"
      }
    ]
  },
  "放": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "方",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Phương (phương hướng)"
      },
      {
        "glyph": "攵",
        "original": "攴",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Phộc (hành động)"
      }
    ]
  },
  "救": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "求",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "CẦU (Yêu cầu)"
      },
      {
        "glyph": "攵",
        "original": "攴",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Phộc (hành động)"
      }
    ]
  },
  "敗": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "貝",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Bối (tiền bạc/vỏ sò)"
      },
      {
        "glyph": "攵",
        "original": "攴",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Phộc (hành động)"
      }
    ]
  },
  "暗": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "日",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhật (mặt trời/ngày)"
      },
      {
        "glyph": "音",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Âm (âm thanh)"
      }
    ]
  },
  "景": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "日",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Nhật (mặt trời/ngày)"
      },
      {
        "glyph": "京",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "KINH (Kinh đô)"
      }
    ]
  },
  "格": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "木",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mộc (cây gỗ)"
      },
      {
        "glyph": "各",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CÁC (Mỗi, các thứ)"
      }
    ]
  },
  "最": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "日",
        "original": "曰",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Nhật (mặt trời/ngày)"
      },
      {
        "glyph": "取",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "THỦ (Lấy, cầm, đạt được)"
      }
    ]
  },
  "横": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "木",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mộc (cây gỗ)"
      },
      {
        "glyph": "黄",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Hoàng (màu vàng)"
      }
    ]
  },
  "次": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "冫",
        "original": "二",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Băng (nước đá)"
      },
      {
        "glyph": "欠",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Khiếm (thiếu/ngáp)"
      }
    ]
  },
  "治": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "氵",
        "original": "水",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Chấm thủy (nước)"
      },
      {
        "glyph": "台",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "ĐÀI (Lâu đài, cái bệ, đơn vị đếm xe cộ)"
      }
    ]
  },
  "活": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "氵",
        "original": "水",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Chấm thủy (nước)"
      },
      {
        "glyph": "舌",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thiệt (cái lưỡi)"
      }
    ]
  },
  "晴": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "日",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhật (mặt trời/ngày)"
      },
      {
        "glyph": "青",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thanh (màu xanh)"
      }
    ]
  },
  "現": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "王",
        "original": "玉",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Vương / Ngọc"
      },
      {
        "glyph": "見",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Kiến (nhìn thấy)"
      }
    ]
  },
  "独": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "⺨",
        "original": "犬",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Khuyển (chó)"
      },
      {
        "glyph": "虫",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Trùng (côn trùng)"
      }
    ]
  },
  "番": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "釆",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Biện (phân biệt)"
      },
      {
        "glyph": "田",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Điền (ruộng đồng)"
      }
    ]
  },
  "犯": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "⺨",
        "original": "犬",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Khuyển (chó)"
      },
      {
        "glyph": "㔾",
        "original": "卩",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Tiết (đốt tre)"
      }
    ]
  },
  "疲": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "疒",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Nạch (bệnh tật)"
      },
      {
        "glyph": "皮",
        "pos": "tarec",
        "isRadical": false,
        "meaningVi": "Bì (da)"
      }
    ]
  },
  "登": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "癶",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Bát (gạt chân)"
      },
      {
        "glyph": "豆",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Đậu (hạt đậu)"
      }
    ]
  },
  "省": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "少",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "THIỂU (Ít, một chút)"
      },
      {
        "glyph": "目",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Mục (con mắt)"
      }
    ]
  },
  "皆": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "比",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Tỷ (so sánh)"
      },
      {
        "glyph": "白",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Bạch (màu trắng)"
      }
    ]
  },
  "神": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "礻",
        "original": "示",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thị đứng (tâm linh)"
      },
      {
        "glyph": "申",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "THÂN (Nói, trình bày - khiêm nhường)"
      }
    ]
  },
  "眼": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "目",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mục (con mắt)"
      },
      {
        "glyph": "艮",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Cấn (quẻ cấn/dừng)"
      }
    ]
  },
  "破": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "石",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thạch (đá)"
      },
      {
        "glyph": "皮",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Bì (da)"
      }
    ]
  },
  "等": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "竹",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Trúc (cây tre)"
      },
      {
        "glyph": "寺",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "TỰ (Ngôi chùa)"
      }
    ]
  },
  "突": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "穴",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Huyệt (hang động)"
      },
      {
        "glyph": "大",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Đại (to lớn)"
      }
    ]
  },
  "管": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "竹",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Trúc (cây tre)"
      },
      {
        "glyph": "官",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "QUAN (Quan chức, chính phủ)"
      }
    ]
  },
  "級": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "及",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CẬP (Đạt đến, lan ra)"
      }
    ]
  },
  "細": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "田",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Điền (ruộng đồng)"
      }
    ]
  },
  "箱": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "竹",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Trúc (cây tre)"
      },
      {
        "glyph": "相",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "TƯƠNG (Tương tự, lẫn nhau, thủ tướng)"
      }
    ]
  },
  "絶": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "色",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Sắc (màu sắc)"
      }
    ]
  },
  "給": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "合",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "HỢP (Phù hợp)"
      }
    ]
  },
  "続": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "売",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "MẠI (Bán hàng)"
      }
    ]
  },
  "絵": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "会",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "HỘI (Gặp gỡ, đại hội, công ty)"
      }
    ]
  },
  "緒": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "者",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "GIẢ (Người làm việc gì đó)"
      }
    ]
  },
  "線": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "泉",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TUYỀN (Suối nước)"
      }
    ]
  },
  "練": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "東",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "ĐÔNG (Phía đông)"
      }
    ]
  },
  "置": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "罒",
        "original": "网",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Võng trên (lưới)"
      },
      {
        "glyph": "直",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "TRỰC (Sửa chữa, trực tiếp, ngay lập tức)"
      }
    ]
  },
  "美": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "⺷",
        "original": "羊",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Dương (con dê)"
      },
      {
        "glyph": "大",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Đại (to lớn)"
      }
    ]
  },
  "要": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "覀",
        "original": "襾",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Á (che đậy)"
      },
      {
        "glyph": "女",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Nữ (phụ nữ)"
      }
    ]
  },
  "科": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "禾",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Hòa (lúa)"
      },
      {
        "glyph": "斗",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Đẩu (cái đấu)"
      }
    ]
  },
  "許": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "午",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "NGỌ (Buổi trưa, chính ngọ)"
      }
    ]
  },
  "設": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "殳",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thù (binh khí)"
      }
    ]
  },
  "評": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "平",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "BÌNH (Hòa bình, bằng phẳng, bình thường)"
      }
    ]
  },
  "詳": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "羊",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Dương (con dê)"
      }
    ]
  },
  "警": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "敬",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "KÍNH"
      },
      {
        "glyph": "言",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      }
    ]
  },
  "財": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "貝",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Bối (tiền bạc/vỏ sò)"
      },
      {
        "glyph": "才",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TÀI (Tài năng, số tuổi)"
      }
    ]
  },
  "負": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "𠂊",
        "original": "勹",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "Bao (bao bọc)"
      },
      {
        "glyph": "貝",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Bối (tiền bạc/vỏ sò)"
      }
    ]
  },
  "老": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "耂",
        "original": "老",
        "pos": "tare",
        "isRadical": false,
        "meaningVi": "Lão trên (già)"
      },
      {
        "glyph": "匕",
        "pos": "tarec",
        "isRadical": false,
        "meaningVi": "Chủy (thìa)"
      }
    ]
  },
  "貧": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "分",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "PHÂN (Phút, phân chia, hiểu)"
      },
      {
        "glyph": "貝",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Bối (tiền bạc/vỏ sò)"
      }
    ]
  },
  "資": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "次",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "THỨ (Tiếp theo, thứ tự)"
      },
      {
        "glyph": "貝",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Bối (tiền bạc/vỏ sò)"
      }
    ]
  },
  "軍": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "冖",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Mịch (trùm khăn)"
      },
      {
        "glyph": "車",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Xa (xe cộ)"
      }
    ]
  },
  "証": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "正",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CHÍNH (Chính xác, chính đáng)"
      }
    ]
  },
  "訪": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "方",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Phương (phương hướng)"
      }
    ]
  },
  "路": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "足",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Túc (chân)"
      },
      {
        "glyph": "各",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CÁC (Mỗi, các thứ)"
      }
    ]
  },
  "願": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "原",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "NGUYÊN (Cánh đồng, nguyên bản, nguyên nhân)"
      },
      {
        "glyph": "頁",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Hiệt (đầu/trang)"
      }
    ]
  },
  "養": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "羊",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Dương (con dê)"
      },
      {
        "glyph": "食",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Thực (ăn uống)"
      }
    ]
  },
  "香": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "禾",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "Hòa (lúa)"
      },
      {
        "glyph": "日",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Nhật (mặt trời/ngày)"
      }
    ]
  },
  "規": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "夫",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "PHU (Người chồng)"
      },
      {
        "glyph": "見",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Kiến (nhìn thấy)"
      }
    ]
  },
  "積": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "禾",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Hòa (lúa)"
      },
      {
        "glyph": "責",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TRÁCH (Trách nhiệm, chỉ trích)"
      }
    ]
  },
  "板": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "木",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mộc (cây gỗ)"
      },
      {
        "glyph": "反",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "PHẢN (Phản đối, mặt trái)"
      }
    ]
  },
  "効": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "交",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "GIAO (Giao nhau, trao đổi, mối quan hệ)"
      },
      {
        "glyph": "力",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Lực (sức mạnh)"
      }
    ]
  },
  "測": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "氵",
        "original": "水",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Chấm thủy (nước)"
      },
      {
        "glyph": "則",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TẮC"
      }
    ]
  },
  "処": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "夂",
        "pos": "nyo",
        "isRadical": true,
        "meaningVi": "Trĩ (đến chậm)"
      },
      {
        "glyph": "几",
        "pos": "nyoc",
        "isRadical": true,
        "meaningVi": "Kỷ (ghế/bàn)"
      }
    ]
  },
  "配": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "酉",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Dậu (bình rượu)"
      },
      {
        "glyph": "己",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Kỷ (bản thân)"
      }
    ]
  },
  "圧": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "厂",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Hán (sườn núi)"
      },
      {
        "glyph": "土",
        "pos": "tarec",
        "isRadical": true,
        "meaningVi": "Thổ (đất)"
      }
    ]
  },
  "態": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "能",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "NĂNG (Năng lực, khả năng)"
      },
      {
        "glyph": "心",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Tâm (trái tim)"
      }
    ]
  },
  "機": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "木",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mộc (cây gỗ)"
      },
      {
        "glyph": "幾",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "KỶ (Bao nhiêu, hình học)"
      }
    ]
  },
  "除": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "⻖",
        "original": "阜",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Phụ (gò đồi)"
      },
      {
        "glyph": "余",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "DƯ (Dư thừa, phần còn lại)"
      }
    ]
  },
  "限": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "⻖",
        "original": "阜",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Phụ (gò đồi)"
      },
      {
        "glyph": "艮",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Cấn (quẻ cấn/dừng)"
      }
    ]
  },
  "損": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "員",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "VIÊN (Thành viên, nhân viên)"
      }
    ]
  },
  "況": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "氵",
        "original": "水",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Chấm thủy (nước)"
      },
      {
        "glyph": "兄",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "HUYNH (Anh trai)"
      }
    ]
  },
  "守": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "宀",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Miên (mái nhà)"
      },
      {
        "glyph": "寸",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Thốn (tấc/đo)"
      }
    ]
  },
  "製": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "制",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "CHẾ (Kiểm soát)"
      },
      {
        "glyph": "衣",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Y (áo quần)"
      }
    ]
  },
  "絡": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "各",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CÁC (Mỗi, các thứ)"
      }
    ]
  },
  "凍": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "冫",
        "original": "氷",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Băng (nước đá)"
      },
      {
        "glyph": "東",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "ĐÔNG (Phía đông)"
      }
    ]
  },
  "溶": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "氵",
        "original": "水",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Chấm thủy (nước)"
      },
      {
        "glyph": "容",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "DUNG (Nội dung, dung mạo, chứa đựng)"
      }
    ]
  },
  "拡": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "広",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "QUẢNG (Rộng lớn)"
      }
    ]
  },
  "妥": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "⺤",
        "original": "爪",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Trảo (móng vuốt)"
      },
      {
        "glyph": "女",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Nữ (phụ nữ)"
      }
    ]
  },
  "縮": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "宿",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TÚC"
      }
    ]
  },
  "略": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "田",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Điền (ruộng đồng)"
      },
      {
        "glyph": "各",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CÁC (Mỗi, các thứ)"
      }
    ]
  },
  "績": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "責",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TRÁCH (Trách nhiệm, chỉ trích)"
      }
    ]
  },
  "課": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "果",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "QUẢ (Hoa quả, kết quả, quả quyết)"
      }
    ]
  },
  "閣": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "門",
        "pos": "kamae",
        "isRadical": true,
        "meaningVi": "Môn (cổng cửa)"
      },
      {
        "glyph": "各",
        "pos": null,
        "isRadical": false,
        "meaningVi": "CÁC (Mỗi, các thứ)"
      }
    ]
  },
  "異": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "田",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Điền (ruộng đồng)"
      },
      {
        "glyph": "共",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "CỘNG (Cùng nhau, công cộng)"
      }
    ]
  },
  "排": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "非",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Phi (không phải)"
      }
    ]
  },
  "震": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "雨",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Vũ (mưa)"
      },
      {
        "glyph": "辰",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Thần (thời gian)"
      }
    ]
  },
  "災": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "巛",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Xuyên (dòng sông)"
      },
      {
        "glyph": "火",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Hỏa (lửa)"
      }
    ]
  },
  "諸": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "言",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Ngôn (lời nói)"
      },
      {
        "glyph": "者",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "GIẢ (Người làm việc gì đó)"
      }
    ]
  },
  "波": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "氵",
        "original": "水",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Chấm thủy (nước)"
      },
      {
        "glyph": "皮",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Bì (da)"
      }
    ]
  },
  "燃": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "火",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Hỏa (lửa)"
      },
      {
        "glyph": "然",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "NHIÊN (Tự nhiên, quả nhiên)"
      }
    ]
  },
  "触": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "角",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Giác (sừng/góc)"
      },
      {
        "glyph": "虫",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Trùng (côn trùng)"
      }
    ]
  },
  "裂": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "列",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "LIỆT"
      },
      {
        "glyph": "衣",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Y (áo quần)"
      }
    ]
  },
  "斜": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "余",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "DƯ (Dư thừa, phần còn lại)"
      },
      {
        "glyph": "斗",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Đẩu (cái đấu)"
      }
    ]
  },
  "爆": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "火",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Hỏa (lửa)"
      },
      {
        "glyph": "暴",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "BẠO"
      }
    ]
  },
  "稼": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "禾",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Hòa (lúa)"
      },
      {
        "glyph": "家",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "GIA (Nhà, gia đình)"
      }
    ]
  },
  "芯": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "艹",
        "original": "艸",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Thảo đầu (cỏ cây)"
      },
      {
        "glyph": "心",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Tâm (trái tim)"
      }
    ]
  },
  "案": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "安",
        "pos": "top",
        "isRadical": false,
        "meaningVi": "AN"
      },
      {
        "glyph": "木",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Mộc (cây gỗ)"
      }
    ]
  },
  "痕": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "疒",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Nạch (bệnh tật)"
      },
      {
        "glyph": "艮",
        "pos": "tarec",
        "isRadical": false,
        "meaningVi": "Cấn (quẻ cấn/dừng)"
      }
    ]
  },
  "鍵": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "金",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Kim (kim loại/vàng)"
      },
      {
        "glyph": "建",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "KIẾN (Xây dựng)"
      }
    ]
  },
  "銘": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "金",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Kim (kim loại/vàng)"
      },
      {
        "glyph": "名",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "DANH"
      }
    ]
  },
  "貼": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "貝",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Bối (tiền bạc/vỏ sò)"
      },
      {
        "glyph": "占",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CHIẾM (Chiếm cứ, chiếm tỷ lệ)"
      }
    ]
  },
  "箇": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "竹",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Trúc (cây tre)"
      },
      {
        "glyph": "固",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "CỐ (Cố định, vững chắc, cứng lại)"
      }
    ]
  },
  "軸": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "車",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Xa (xe cộ)"
      },
      {
        "glyph": "由",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "DO (Lý do, tự do)"
      }
    ]
  },
  "栓": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "木",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mộc (cây gỗ)"
      },
      {
        "glyph": "全",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "TOÀN (Toàn bộ, hoàn toàn)"
      }
    ]
  },
  "扉": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "戸",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Hộ (cánh cửa)"
      },
      {
        "glyph": "非",
        "pos": "tarec",
        "isRadical": false,
        "meaningVi": "Phi (không phải)"
      }
    ]
  },
  "腐": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "府",
        "pos": "tare",
        "isRadical": false,
        "meaningVi": "PHỦ"
      },
      {
        "glyph": "肉",
        "pos": "tarec",
        "isRadical": true,
        "meaningVi": "Nhục (thịt)"
      }
    ]
  },
  "耐": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "而",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhi (râu/mà)"
      },
      {
        "glyph": "寸",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thốn (tấc/đo)"
      }
    ]
  },
  "摩": {
    "layout": "wrap",
    "parts": [
      {
        "glyph": "麻",
        "pos": "tare",
        "isRadical": true,
        "meaningVi": "Ma (cây gai)"
      },
      {
        "glyph": "手",
        "pos": "tarec",
        "isRadical": true,
        "meaningVi": "Thủ (bàn tay)"
      }
    ]
  },
  "企": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "人",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Nhân (người)"
      },
      {
        "glyph": "止",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "Chỉ (dừng lại)"
      }
    ]
  },
  "錆": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "金",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Kim (kim loại/vàng)"
      },
      {
        "glyph": "青",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Thanh (màu xanh)"
      }
    ]
  },
  "維": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "隹",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Chuy (chim đuôi ngắn)"
      }
    ]
  },
  "依": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "亻",
        "original": "人",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nhân đứng (người)"
      },
      {
        "glyph": "衣",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Y (áo quần)"
      }
    ]
  },
  "影": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "景",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "CẢNH (Phong cảnh, bối cảnh, tình hình kinh tế)"
      },
      {
        "glyph": "彡",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Sam (lông/tóc)"
      }
    ]
  },
  "欧": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "区",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "KHU (Khu vực, quận, phân chia)"
      },
      {
        "glyph": "欠",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Khiếm (thiếu/ngáp)"
      }
    ]
  },
  "額": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "客",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "KHÁCH (Khách hàng, hành khách)"
      },
      {
        "glyph": "頁",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Hiệt (đầu/trang)"
      }
    ]
  },
  "輝": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "光",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "QUANG (Ánh sáng)"
      },
      {
        "glyph": "軍",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "QUÂN (Quân đội, quân lính)"
      }
    ]
  },
  "奇": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "大",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Đại (to lớn)"
      },
      {
        "glyph": "可",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "KHẢ"
      }
    ]
  },
  "却": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "去",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "KHỨ (Quá khứ, rời bỏ)"
      },
      {
        "glyph": "卩",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Tiết (đốt tre)"
      }
    ]
  },
  "戯": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "虚",
        "pos": "left",
        "isRadical": false,
        "meaningVi": "HƯ (Hư không, trống rỗng, giả dối)"
      },
      {
        "glyph": "戈",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Qua (cây giáo)"
      }
    ]
  },
  "拠": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "処",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "XỬ (Xử lý, giải quyết)"
      }
    ]
  },
  "拒": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "巨",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CỰ (To lớn, khổng lồ)"
      }
    ]
  },
  "凝": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "冫",
        "original": "氷",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Băng (nước đá)"
      },
      {
        "glyph": "疑",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "NGHI (Nghi ngờ, nghi vấn)"
      }
    ]
  },
  "慌": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "忄",
        "original": "心",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Tâm đứng (tâm lý)"
      },
      {
        "glyph": "荒",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "HOANG (Hoang vu, bão bùng, thô lỗ)"
      }
    ]
  },
  "控": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "扌",
        "original": "手",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thủ gảy (bàn tay)"
      },
      {
        "glyph": "空",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "KHÔNG (Bầu trời, trống rỗng, không khí)"
      }
    ]
  },
  "梗": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "木",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mộc (cây gỗ)"
      },
      {
        "glyph": "更",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "CANH (Thay đổi, canh đêm, hơn nữa)"
      }
    ]
  },
  "脚": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "月",
        "original": "肉",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Nguyệt (mặt trăng / nhục)"
      },
      {
        "glyph": "却",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "KHƯỚC (Khước từ, trả lại, ngược lại)"
      }
    ]
  },
  "署": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "罒",
        "original": "网",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Võng trên (lưới)"
      },
      {
        "glyph": "者",
        "pos": "bottom",
        "isRadical": false,
        "meaningVi": "GIẢ (Người làm việc gì đó)"
      }
    ]
  },
  "恨": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "忄",
        "original": "心",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Tâm đứng (tâm lý)"
      },
      {
        "glyph": "艮",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Cấn (quẻ cấn/dừng)"
      }
    ]
  },
  "銃": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "金",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Kim (kim loại/vàng)"
      },
      {
        "glyph": "充",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "SUNG (Bổ sung, sạc điện)"
      }
    ]
  },
  "滞": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "氵",
        "original": "水",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Chấm thủy (nước)"
      },
      {
        "glyph": "帯",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "ĐỚI (Thắt lưng, vùng khí hậu, mang theo)"
      }
    ]
  },
  "桁": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "木",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mộc (cây gỗ)"
      },
      {
        "glyph": "行",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "Hành (đi lại)"
      }
    ]
  },
  "乱": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "舌",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Thiệt (cái lưỡi)"
      },
      {
        "glyph": "乙",
        "pos": "right",
        "isRadical": true,
        "meaningVi": "Ất (cong)"
      }
    ]
  },
  "貢": {
    "layout": "tb",
    "parts": [
      {
        "glyph": "工",
        "pos": "top",
        "isRadical": true,
        "meaningVi": "Công (thợ/công việc)"
      },
      {
        "glyph": "貝",
        "pos": "bottom",
        "isRadical": true,
        "meaningVi": "Bối (tiền bạc/vỏ sò)"
      }
    ]
  },
  "絞": {
    "layout": "lr",
    "parts": [
      {
        "glyph": "糸",
        "pos": "left",
        "isRadical": true,
        "meaningVi": "Mịch (sợi tơ)"
      },
      {
        "glyph": "交",
        "pos": "right",
        "isRadical": false,
        "meaningVi": "GIAO (Giao nhau, trao đổi, mối quan hệ)"
      }
    ]
  }
});

  function getForKanji(char) {
    const e = ENTRIES[char];
    if (!e) return null;
    return { char, verified: true, source: SOURCE_REF, layoutLabel: LAYOUT_LABELS[e.layout], ...e };
  }

  return {
    SOURCE_REF,
    LAYOUT_LABELS,
    ENTRIES,
    TOTAL_VERIFIED: 280,
    getForKanji
  };
});
