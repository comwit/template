/**
 * 견본 상점의 내용. 연결하기 전에는 이 파일을 고치면 화면이 바뀌고, `pnpm seed:catalog` 가 그대로 DB 로 옮긴다.
 * 사진은 `public/sample/` 에 두고 확장자까지 적는다. 카테고리와 상품의 `id` 는 주소로도 쓰므로 영문 소문자, 숫자, 하이픈만 쓴다.
 */
type Option = { name: string; values: string[] };
export type SampleItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  images: string[];
  /** 옵션마다 값을 모두 곱해 SKU 를 만든다. 비우면 옵션 없는 상품 하나다. */
  options?: Option[];
  /** 품절로 보일 옵션 조합. 값을 `/` 로 잇는다. */
  soldOut?: string[];
  /** 옵션 값에 붙이는 색과 사진. */
  swatches?: { value: string; color?: string; image?: string }[];
  scenes?: { image: string; title: string; text: string }[];
  facts?: [name: string, value: string][];
  table?: { title: string; columns: string[]; rows: string[][] };
};

/** 견본 사진의 크기. 여기 없는 파일은 정사각형 상품 사진(1000×1000)으로 본다. */
export const pictureSizes: Record<string, [width: number, height: number]> = {
  "scene-kitchen.svg": [1200, 900],
  "scene-desk.svg": [1200, 900],
  "scene-living.svg": [1200, 900],
  "scene-bag.svg": [1200, 900],
  "section-desk.svg": [1200, 1500],
  "banner-1.svg": [1920, 720],
  "banner-2.svg": [1920, 720],
  "banner-3.svg": [1920, 720],
};

export const categories = [
  { id: "kitchen", name: "주방", image: "scene-kitchen.svg" },
  { id: "desk", name: "문구", image: "scene-desk.svg" },
  { id: "living", name: "생활", image: "scene-living.svg" },
  { id: "bag", name: "가방", image: "scene-bag.svg" },
];

export const items: SampleItem[] = [
  {
    id: "mug",
    name: "데일리 머그컵",
    category: "kitchen",
    price: 14000,
    description: "손에 편하게 잡히는 350ml 머그컵이에요.",
    images: ["mug.svg", "mug-2.svg"],
    options: [{ name: "색상", values: ["아이보리", "그린"] }],
    swatches: [
      { value: "아이보리", color: "#f7f5f0", image: "mug.svg" },
      { value: "그린", color: "#7f9f8b", image: "mug-2.svg" },
    ],
    scenes: [
      {
        image: "scene-kitchen.svg",
        title: "아침마다 꺼내 쓰는 컵",
        text: "어떤 식탁에도 어울리는 차분한 두 가지 색이에요.",
      },
    ],
    facts: [
      ["소재", "도자기"],
      ["용량", "350ml"],
      ["세척", "식기세척기 사용 가능"],
    ],
    table: {
      title: "크기",
      columns: ["구분", "지름", "높이"],
      rows: [["머그컵", "8.5cm", "9.5cm"]],
    },
  },
  {
    id: "plate",
    name: "둥근 접시",
    category: "kitchen",
    price: 16000,
    description: "한 끼를 담기 좋은 둥근 접시예요.",
    images: ["plate.svg"],
    options: [{ name: "크기", values: ["작은 접시", "큰 접시"] }],
    facts: [["소재", "도자기"]],
    table: {
      title: "크기",
      columns: ["구분", "지름"],
      rows: [
        ["작은 접시", "18cm"],
        ["큰 접시", "25cm"],
      ],
    },
  },
  {
    id: "bottle",
    name: "가벼운 물병",
    category: "kitchen",
    price: 19000,
    description: "가방에 넣고 다니기 좋은 500ml 물병이에요.",
    images: ["bottle.svg", "bottle-2.svg"],
    options: [{ name: "색상", values: ["블루", "코랄"] }],
    soldOut: ["코랄"],
    swatches: [
      { value: "블루", color: "#8fb0c9", image: "bottle.svg" },
      { value: "코랄", color: "#e4a58f", image: "bottle-2.svg" },
    ],
    facts: [
      ["소재", "트라이탄"],
      ["용량", "500ml"],
    ],
  },
  {
    id: "notebook",
    name: "줄 노트",
    category: "desk",
    price: 8000,
    description: "펼치면 평평하게 놓이는 A5 줄 노트예요.",
    images: ["notebook.svg", "notebook-2.svg"],
    options: [{ name: "색상", values: ["오렌지", "네이비"] }],
    swatches: [
      { value: "오렌지", color: "#c96f4a", image: "notebook.svg" },
      { value: "네이비", color: "#4f6f8f", image: "notebook-2.svg" },
    ],
    scenes: [
      {
        image: "scene-desk.svg",
        title: "책상 위에 늘 두는 노트",
        text: "하루를 적기 좋은 128쪽이에요.",
      },
    ],
    facts: [
      ["크기", "A5"],
      ["쪽수", "128쪽"],
    ],
  },
  {
    id: "pencil",
    name: "연필 세 자루",
    category: "desk",
    price: 4500,
    description: "부드럽게 써지는 2B 연필 세 자루예요.",
    images: ["pencil.svg"],
    facts: [
      ["구성", "3자루"],
      ["심", "2B"],
    ],
  },
  {
    id: "lamp",
    name: "책상 조명",
    category: "desk",
    price: 48000,
    description: "눈부심 없이 은은하게 비추는 조명이에요.",
    images: ["lamp.svg"],
    facts: [
      ["높이", "42cm"],
      ["전구", "E26, 포함"],
    ],
  },
  {
    id: "blanket",
    name: "포근한 담요",
    category: "living",
    price: 39000,
    description: "소파에 걸쳐 두기 좋은 도톰한 담요예요.",
    images: ["blanket.svg", "blanket-2.svg"],
    options: [{ name: "색상", values: ["베이지", "그레이"] }],
    swatches: [
      { value: "베이지", color: "#c9b79c", image: "blanket.svg" },
      { value: "그레이", color: "#8da0a8", image: "blanket-2.svg" },
    ],
    scenes: [
      {
        image: "scene-living.svg",
        title: "거실에 두는 한 장",
        text: "무릎을 덮기에도, 낮잠을 자기에도 넉넉해요.",
      },
    ],
    facts: [
      ["소재", "면 100%"],
      ["크기", "130 × 170cm"],
    ],
  },
  {
    id: "pot",
    name: "작은 화분",
    category: "living",
    price: 22000,
    description: "햇빛이 드는 창가에 두기 좋은 화분이에요.",
    images: ["pot.svg"],
    facts: [
      ["소재", "토분"],
      ["지름", "14cm"],
    ],
  },
  {
    id: "clock",
    name: "벽시계",
    category: "living",
    price: 32000,
    description: "초침 소리가 나지 않는 벽시계예요.",
    images: ["clock.svg"],
    facts: [["지름", "28cm"]],
  },
  {
    id: "tote",
    name: "면 에코백",
    category: "bag",
    price: 18000,
    description: "장 볼 때도, 가볍게 나갈 때도 편한 가방이에요.",
    images: ["tote.svg", "tote-2.svg"],
    options: [{ name: "색상", values: ["내추럴", "카키"] }],
    swatches: [
      { value: "내추럴", color: "#e9dfc9", image: "tote.svg" },
      { value: "카키", color: "#5f6b5c", image: "tote-2.svg" },
    ],
    facts: [["소재", "면 100%"]],
  },
  {
    id: "pouch",
    name: "지퍼 파우치",
    category: "bag",
    price: 12000,
    description: "작은 물건을 모아 두는 파우치예요.",
    images: ["pouch.svg"],
    facts: [["크기", "22 × 14cm"]],
  },
  {
    id: "backpack",
    name: "매일 메는 배낭",
    category: "bag",
    price: 69000,
    description: "노트북까지 들어가는 18L 배낭이에요.",
    images: ["backpack.svg", "backpack-2.svg"],
    options: [{ name: "색상", values: ["블루", "브라운"] }],
    swatches: [
      { value: "블루", color: "#5d7391", image: "backpack.svg" },
      { value: "브라운", color: "#c58a4e", image: "backpack-2.svg" },
    ],
    scenes: [
      {
        image: "scene-bag.svg",
        title: "출근길에도 주말에도",
        text: "앞주머니에 자주 꺼내는 물건을 넣어 두세요.",
      },
    ],
    facts: [
      ["용량", "18L"],
      ["무게", "620g"],
    ],
  },
];

/** `category` 나 `product` 하나를 고르면 그 화면으로 이어진다. */
export const banners: {
  image: string;
  color: string;
  title: string;
  text: string;
  category?: string;
  product?: string;
}[] = [
  {
    image: "banner-1.svg",
    color: "#e9e4d9",
    title: "매일 쓰는 물건부터",
    text: "주방에 두고 자주 꺼내 쓰는 것들을 모았어요.",
    category: "kitchen",
  },
  {
    image: "banner-2.svg",
    color: "#dfe5ea",
    title: "책상을 새로 정리할 때",
    text: "쓰고 그리고 비추는 문구를 골라보세요.",
    category: "desk",
  },
  {
    image: "banner-3.svg",
    color: "#e2e8df",
    title: "가볍게 메고 나가요",
    text: "노트북까지 들어가는 18L 배낭이에요.",
    product: "backpack",
  },
];

export const sections: { title: string; image?: string; items: string[] }[] = [
  {
    title: "주방에서 매일",
    items: ["mug", "plate", "bottle", "pot"],
  },
  {
    title: "책상 위의 한 벌",
    image: "section-desk.svg",
    items: ["lamp", "notebook", "pencil", "clock"],
  },
  {
    title: "나갈 때 챙겨요",
    items: ["tote", "backpack", "pouch", "bottle"],
  },
];

export const detailNotice =
  "견본 상품이에요. 그림, 가격, 재고를 실제 상품으로 바꿔주세요.";
