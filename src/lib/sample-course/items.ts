/**
 * 견본 플랫폼의 내용. 연결하기 전에는 이 파일을 고치면 화면이 바뀌고, `pnpm seed:catalog` 가 그대로 DB 로 옮긴다.
 * 사진은 `public/sample/` 에 두고 확장자까지 적는다. `id` 는 주소로도 쓰므로 영문 소문자, 숫자, 하이픈만 쓴다.
 * 소개와 레슨 자료는 마크다운이다.
 */
export type SampleLesson = {
  title: string;
  minutes: number;
  /** 유튜브 주소나 영상 파일의 https 주소. 비우면 강의실에 영상 자리만 나온다. */
  video?: string;
  /** 신청하지 않아도 볼 수 있는 레슨. 영상이 있어야 상세 화면에서 열린다. */
  preview?: boolean;
  content: string;
};
export type SampleCourse = {
  id: string;
  title: string;
  category: string;
  teacher: string;
  level: "beginner" | "intermediate" | "advanced";
  price: number;
  /** 할인가. 0 이면 무료다. */
  sale?: number;
  summary: string;
  image: string;
  description: string;
  sections: { title: string; lessons: SampleLesson[] }[];
};

/** 견본 사진의 크기. 여기 없는 파일은 강의 사진(1280×720)으로 본다. */
export const pictureSizes: Record<string, [width: number, height: number]> = {
  "teacher-1.svg": [400, 400],
  "teacher-2.svg": [400, 400],
  "teacher-3.svg": [400, 400],
  "banner-1.svg": [1920, 720],
  "banner-2.svg": [1920, 720],
  "banner-3.svg": [1920, 720],
};

export const categories = [
  { id: "hobby", name: "취미" },
  { id: "work", name: "일" },
  { id: "life", name: "생활" },
];

export const teachers = [
  {
    id: "teacher-1",
    name: "김하나",
    title: "그림과 사진을 가르쳐요",
    bio: "처음 하는 사람도 끝까지 따라올 수 있게 작은 단계로 나눠 알려드려요.",
    image: "teacher-1.svg",
  },
  {
    id: "teacher-2",
    name: "이두리",
    title: "글쓰기와 발표를 가르쳐요",
    bio: "회사에서 바로 쓰는 글과 말을 함께 연습해요.",
    image: "teacher-2.svg",
  },
  {
    id: "teacher-3",
    name: "박세나",
    title: "살림과 요리를 가르쳐요",
    bio: "매일 할 수 있는 만큼만, 오래 가는 습관을 만들어요.",
    image: "teacher-3.svg",
  },
];

export const courses: SampleCourse[] = [
  {
    id: "watercolor",
    title: "수채화 첫 걸음",
    category: "hobby",
    teacher: "teacher-1",
    level: "beginner",
    price: 59000,
    sale: 39000,
    summary: "붓을 처음 잡는 날부터 엽서 한 장을 완성할 때까지 함께해요.",
    image: "course-watercolor.svg",
    description:
      "## 이런 분께 맞아요\n\n- 그림을 처음 그려 보는 분\n- 혼자 하다가 번번이 멈춘 분\n\n## 배우고 나면\n\n물의 양을 조절해 번짐을 만들고, 나만의 엽서를 한 장 완성해요.\n\n## 준비물\n\n고체 물감, 둥근 붓 한 자루, 수채화 종이 다섯 장이면 충분해요.",
    sections: [
      {
        title: "도구와 친해지기",
        lessons: [
          {
            title: "붓과 종이 고르기",
            minutes: 8,
            preview: true,
            content:
              "처음에는 도구를 많이 사지 않아도 돼요. 둥근 붓 8호와 300g 종이로 시작해요.",
          },
          {
            title: "물 조절 연습",
            minutes: 12,
            content:
              "물을 많이, 적게 묻혀 선을 다섯 줄씩 그어 보고 차이를 비교해요.",
          },
        ],
      },
      {
        title: "엽서 한 장 완성하기",
        lessons: [
          {
            title: "나뭇잎 번지기",
            minutes: 15,
            content: "젖은 종이에 색을 떨어뜨려 자연스럽게 번지게 해요.",
          },
          {
            title: "글씨 얹고 마무리",
            minutes: 10,
            content: "완전히 마른 다음 짧은 글을 적어 엽서를 완성해요.",
          },
        ],
      },
    ],
  },
  {
    id: "writing",
    title: "하루 한 장 글쓰기",
    category: "work",
    teacher: "teacher-2",
    level: "beginner",
    price: 45000,
    summary: "메모를 읽기 쉬운 한 장으로 바꾸는 연습이에요.",
    image: "course-writing.svg",
    description:
      "## 이런 분께 맞아요\n\n- 글을 시작하기까지 오래 걸리는 분\n- 쓴 글이 길고 복잡하다는 말을 듣는 분\n\n## 배우고 나면\n\n하고 싶은 말을 한 문장으로 정하고, 그 문장에서 한 장을 만들 수 있어요.",
    sections: [
      {
        title: "쓰기 전에",
        lessons: [
          {
            title: "한 문장으로 정하기",
            minutes: 9,
            preview: true,
            content: "읽는 사람이 기억할 한 문장을 먼저 적어요.",
          },
          {
            title: "메모를 순서대로 놓기",
            minutes: 11,
            content: "메모를 모두 꺼내 비슷한 것끼리 묶고 순서를 정해요.",
          },
        ],
      },
      {
        title: "고쳐 쓰기",
        lessons: [
          {
            title: "긴 문장 나누기",
            minutes: 13,
            content: "한 문장에 하나의 생각만 남겨요. 소리 내어 읽어 보면 쉬워요.",
          },
        ],
      },
    ],
  },
  {
    id: "speaking",
    title: "떨리지 않는 발표",
    category: "work",
    teacher: "teacher-2",
    level: "intermediate",
    price: 69000,
    sale: 52000,
    summary: "자료 준비부터 질문 받기까지 한 번에 연습해요.",
    image: "course-speaking.svg",
    description:
      "## 이런 분께 맞아요\n\n- 발표가 정해지면 잠이 안 오는 분\n- 자료는 만들었는데 말이 꼬이는 분\n\n## 배우고 나면\n\n첫 1분을 자신 있게 시작하고, 예상 질문에 답할 수 있어요.",
    sections: [
      {
        title: "준비하기",
        lessons: [
          {
            title: "첫 1분 만들기",
            minutes: 10,
            preview: true,
            content: "왜 이 이야기를 하는지부터 말해요.",
          },
          {
            title: "한 장에 하나씩",
            minutes: 14,
            content: "화면 한 장에는 전하고 싶은 것 하나만 남겨요.",
          },
          {
            title: "질문 미리 적기",
            minutes: 9,
            content: "받을 것 같은 질문 다섯 개와 답을 짧게 적어요.",
          },
        ],
      },
    ],
  },
  {
    id: "tidying",
    title: "집 정리 기본기",
    category: "life",
    teacher: "teacher-3",
    level: "beginner",
    price: 32000,
    sale: 0,
    summary: "하루 15분, 한 칸씩 비우고 제자리를 정해요.",
    image: "course-tidying.svg",
    description:
      "## 이런 분께 맞아요\n\n- 치워도 며칠이면 돌아가는 분\n- 어디부터 해야 할지 막막한 분\n\n## 배우고 나면\n\n물건마다 자리를 정하고, 15분 안에 원래대로 돌릴 수 있어요.",
    sections: [
      {
        title: "한 칸부터",
        lessons: [
          {
            title: "서랍 하나 비우기",
            minutes: 7,
            preview: true,
            content: "모두 꺼내고, 쓰는 것만 다시 넣어요.",
          },
          {
            title: "제자리 정하기",
            minutes: 9,
            content: "쓰는 곳 가까이에 두고 이름을 붙여요.",
          },
        ],
      },
    ],
  },
  {
    id: "cooking",
    title: "매일 먹는 한 그릇",
    category: "life",
    teacher: "teacher-3",
    level: "beginner",
    price: 49000,
    summary: "냉장고에 있는 재료로 20분 안에 한 끼를 만들어요.",
    image: "course-cooking.svg",
    description:
      "## 이런 분께 맞아요\n\n- 배달 대신 집밥을 늘리고 싶은 분\n- 재료가 늘 남는 분\n\n## 배우고 나면\n\n기본 양념 하나로 다섯 가지 그릇을 만들 수 있어요.",
    sections: [
      {
        title: "기본 양념",
        lessons: [
          {
            title: "간장 양념 한 병",
            minutes: 8,
            preview: true,
            content: "간장, 물, 설탕을 2:2:1로 섞어 한 병 만들어 둬요.",
          },
          {
            title: "채소 덮밥",
            minutes: 12,
            content: "단단한 채소부터 볶고 양념은 마지막에 넣어요.",
          },
          {
            title: "국물 한 그릇",
            minutes: 14,
            content: "양념을 물에 풀고 남은 채소를 넣어 끓여요.",
          },
        ],
      },
    ],
  },
  {
    id: "photo",
    title: "스마트폰으로 찍는 일상 사진",
    category: "hobby",
    teacher: "teacher-1",
    level: "beginner",
    price: 42000,
    summary: "빛과 거리를 바꿔 같은 장면을 다르게 담아요.",
    image: "course-photo.svg",
    description:
      "## 이런 분께 맞아요\n\n- 사진이 늘 어둡거나 흔들리는 분\n- 여행 사진을 더 잘 남기고 싶은 분\n\n## 배우고 나면\n\n창가의 빛을 쓰고, 찍은 사진을 3분 안에 고칠 수 있어요.",
    sections: [
      {
        title: "잘 찍기",
        lessons: [
          {
            title: "창가의 빛 쓰기",
            minutes: 9,
            preview: true,
            content: "창을 옆에 두고 찍으면 입체감이 살아나요.",
          },
          {
            title: "한 걸음 다가가기",
            minutes: 8,
            content: "확대 대신 한 걸음 다가가요.",
          },
        ],
      },
      {
        title: "고치기",
        lessons: [
          {
            title: "밝기와 색 맞추기",
            minutes: 10,
            content: "밝기, 대비, 색온도 순서로 조금씩 움직여요.",
          },
        ],
      },
    ],
  },
];

/** 강의를 묶어 파는 상품. 파일을 파는 상품은 연결한 뒤 관리자에서 올린다. */
export const bundles = [
  {
    id: "work-pack",
    title: "글쓰기와 발표 묶음",
    category: "work",
    price: 97000,
    sale: 79000,
    summary: "쓰기와 말하기를 이어서 배우는 두 강의예요.",
    image: "course-speaking.svg",
    description:
      "두 강의를 함께 신청하면 바로 모두 들을 수 있어요. 글을 정리한 다음 그 글로 발표를 준비해요.",
    courses: ["writing", "speaking"],
  },
];

/** `course` 를 적으면 그 강의로, 없으면 강의 목록으로 이어진다. */
export const banners: {
  image: string;
  color: string;
  title: string;
  text: string;
  course?: string;
}[] = [
  {
    image: "banner-1.svg",
    color: "#f0e8dd",
    title: "오늘 시작하는 취미",
    text: "붓을 처음 잡는 날부터 함께해요.",
    course: "watercolor",
  },
  {
    image: "banner-2.svg",
    color: "#e3e8ee",
    title: "일에서 바로 쓰는 강의",
    text: "한 장으로 정리하고 또렷하게 말해요.",
    course: "speaking",
  },
  {
    image: "banner-3.svg",
    color: "#f1ebe2",
    title: "집에서 매일 조금씩",
    text: "정리와 요리를 짧은 레슨으로 배워요.",
  },
];

export const notices = [
  {
    title: "강의실을 이렇게 이용해요",
    pinned: true,
    content:
      "신청한 강의는 **내 강의실**에 모여요. 듣던 레슨부터 이어서 볼 수 있고, 모두 마치면 수료증이 나와요.",
  },
  {
    title: "질문은 레슨 아래에 남겨주세요",
    pinned: false,
    content: "강의실의 질문 칸에 적으면 운영자가 확인하고 답해요.",
  },
];
