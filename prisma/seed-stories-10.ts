import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const admin = await prisma.user.findFirst({ where: { role: "ADMIN" } });
  const regularUser = await prisma.user.findFirst({ where: { role: "USER" } });
  if (!admin) throw new Error("Admin user not found");

  const guestPinHash = await bcrypt.hash("1234", 10);

  const stories: Array<{
    title: string;
    content: string;
    isPinned?: boolean;
    authorId: string | null;
    guestPasswordHash: string | null;
    likeCount: number;
    viewCount: number;
    comments?: Array<{
      content: string;
      authorId: string | null;
      guestPasswordHash: string | null;
      likeCount: number;
    }>;
  }> = [
    {
      title: "[안내] 밤의 이야기 자유 게시판 이용 가이드",
      content:
        "안녕하세요, 밤의 백과입니다.\n\n밤의 이야기는 성인들이 서로의 궁금증, 일상 속 솔직한 고민, 용어와 지식에 대한 생각을 편안하게 나누는 자유 공간입니다.\n\n1. 로그인 없이도 '익명의 밤손님'으로 글과 댓글을 작성할 수 있습니다. (수정·삭제용 숫자 4자리 비밀번호 필요)\n2. 특정 업소 홍보·알선·연락처 공유 및 불법 촬영물/미성년 관련 내용은 예고 없이 비노출 처리됩니다.\n3. 서로의 취향과 경험을 존중하는 성숙한 대화를 부탁드립니다.",
      isPinned: true,
      authorId: admin.id,
      guestPasswordHash: null,
      likeCount: 24,
      viewCount: 185,
      comments: [
        {
          content: "로그인 안 해도 편하게 글 쓸 수 있어서 좋네요! 잘 이용하겠습니다.",
          authorId: null,
          guestPasswordHash: guestPinHash,
          likeCount: 5,
        },
      ],
    },
    {
      title: "용어 사전 보다가 '애프터케어'라는 말 처음 알았어요",
      content:
        "그동안 관계 끝나고 나면 왠지 모르게 허전하거나 기분이 가라앉는 날이 있었는데, 그게 상대가 싫어서가 아니라 정서적 교감이나 마무리가 부족해서 그렇다는 걸 여기서 처음 배웠네요.\n\n물 한 잔 챙겨주고 잠깐 안아주는 것만으로도 다음 날 기분이 완전히 달라진다는 글 보고 반성도 하고 공감도 많이 됐습니다.\n다들 관계 후에는 어떻게 마무리하시는 편인가요?",
      authorId: regularUser ? regularUser.id : null,
      guestPasswordHash: regularUser ? null : guestPinHash,
      likeCount: 19,
      viewCount: 142,
      comments: [
        {
          content: "저도 필로우 토크랑 애프터케어 개념 알고 나서 파트너랑 사이가 훨씬 좋아졌어요.",
          authorId: null,
          guestPasswordHash: guestPinHash,
          likeCount: 4,
        },
        {
          content: "수건 챙겨주고 따뜻한 물 갖다주는 작은 배려가 제일 큰 것 같아요.",
          authorId: admin.id,
          guestPasswordHash: null,
          likeCount: 3,
        },
      ],
    },
    {
      title: "윤활제(러브젤) 수용성이랑 실리콘 차이 체감 크나요?",
      content:
        "요즘 건조함 때문에 윤활제를 써보려고 찾아보는데 수용성, 실리콘, 하이브리드 등 종류가 엄청 많더라고요.\n\n실리콘 베이스는 오래가는데 실리콘 토이랑 같이 쓰면 안 된다고 해서 고민 중입니다.\n입문용으로는 역시 세척 편한 수용성이 무난할까요? 끈적임 덜한 타입 쓰시는 분들 경험담 궁금합니다!",
      authorId: null,
      guestPasswordHash: guestPinHash,
      likeCount: 14,
      viewCount: 118,
      comments: [
        {
          content: "입문은 무조건 수용성 추천해요! 침구에 묻어도 물로 지우기 쉽고 토이 소재도 안 가려요.",
          authorId: regularUser ? regularUser.id : null,
          guestPasswordHash: regularUser ? null : guestPinHash,
          likeCount: 6,
        },
      ],
    },
    {
      title: "커플끼리 취향 이야기 꺼내는 거 왜 이렇게 어려울까요",
      content:
        "사귄 지 2년 정도 된 커플인데, 사실 서로 원하는 템포나 해보고 싶은 것들이 조금씩 있거든요.\n\n근데 막상 평소에 말 꺼내려니 '이상하게 보면 어쩌지' 하는 걱정 때문에 자꾸 미루게 되네요.\n용어 사전 링크 보내주면서 '이거 신기하지 않아?' 하고 가볍게 물꼬 터보신 분 계신가요?",
      authorId: null,
      guestPasswordHash: guestPinHash,
      likeCount: 22,
      viewCount: 163,
      comments: [
        {
          content: "술 한잔 가볍게 하면서 '요즘 이런 게 유행이래' 식으로 자연스럽게 꺼내면 분위기 괜찮아요!",
          authorId: null,
          guestPasswordHash: guestPinHash,
          likeCount: 7,
        },
      ],
    },
    {
      title: "성인용품 첫 입문할 때 제일 무난한 게 뭘까요?",
      content:
        "혼자 쓸 용도로도 괜찮고 나중에 파트너랑 같이 쓸 수도 있는 제품으로 알아보고 있습니다.\n\n너무 자극이 세거나 소음이 큰 건 부담스럽고, 세척 관리가 쉬운 의료용 실리콘 제품 위주로 보고 있는데 추천 기준 같은 게 있을까요?\n배터리 방식이나 방수 등급도 중요하게 봐야 하는지 궁금합니다.",
      authorId: regularUser ? regularUser.id : null,
      guestPasswordHash: regularUser ? null : guestPinHash,
      likeCount: 11,
      viewCount: 95,
    },
    {
      title: "콘돔 두께랑 사이즈가 만족도에 진짜 영향이 크네요",
      content:
        "예전에는 편의점에서 아무거나 집어 쓰다가 답답하고 감각이 둔해서 별로라고 생각했는데, 둘레 사이즈 맞춰서 바꿔보고 신세계를 봤습니다.\n\n무조건 얇은 초박형만 좋은 게 아니라 내 사이즈에 맞고 윤활액이 충분한 제품을 고르는 게 핵심이더라고요.\n혹시 사이즈 때문에 불편하셨던 분들은 꼭 폭(mm) 확인해 보세요.",
      authorId: null,
      guestPasswordHash: guestPinHash,
      likeCount: 27,
      viewCount: 210,
      comments: [
        {
          content: "맞아요, 폭 1~2mm 차이인데 착용감이랑 탈락 방지 차이가 엄청 커요.",
          authorId: null,
          guestPasswordHash: guestPinHash,
          likeCount: 5,
        },
      ],
    },
    {
      title: "인터넷에 떠도는 은어 뜻 몰라서 검색하다가 여기 정착함",
      content:
        "커뮤니티나 뉴스 댓글 보다 보면 무슨 말인지 모를 성인 은어들이 엄청 많잖아요.\n\n어디 물어보기도 민망하고 검색하면 이상한 광고 사이트만 잔뜩 뜨는데, 여기는 백과사전처럼 깔끔하게 정리되어 있어서 진짜 편하네요.\n앞으로 모르는 단어 나올 때마다 자주 들를 것 같습니다.",
      authorId: null,
      guestPasswordHash: guestPinHash,
      likeCount: 16,
      viewCount: 129,
    },
    {
      title: "전희에 시간 들이는 게 왜 중요한지 이제야 알겠어요",
      content:
        "어릴 때는 분위기 잡는 게 쑥스럽고 괜히 급하게 넘어가곤 했는데, 나이가 들수록 전희와 스킨십 교감이 본게임보다 훨씬 중요하다는 걸 느낍니다.\n\n서로 긴장 풀리고 충분히 교감한 뒤에 이어지는 게 만족도도 비교가 안 되네요.\n다들 분위기 잡을 때 주로 어떤 음악이나 조명 쓰시는지도 궁금합니다.",
      authorId: regularUser ? regularUser.id : null,
      guestPasswordHash: regularUser ? null : guestPinHash,
      likeCount: 15,
      viewCount: 108,
    },
    {
      title: "뉴스에서 보는 변종 업소 용어들, 진짜 헷갈리는 게 많네요",
      content:
        "일반 마사지 숍인 줄 알았는데 업계에서는 다른 뜻으로 쓰이는 키워드도 있고, 건전 업소랑 불법 변종 업소 명칭이 뒤섞여 있어서 구별하기가 쉽지 않은 것 같아요.\n\n사전에서 법적 기준이랑 같이 정리해 주니까 뉴스 기사 이해하는 데도 도움이 많이 됩니다.",
      authorId: null,
      guestPasswordHash: guestPinHash,
      likeCount: 9,
      viewCount: 88,
    },
    {
      title: "새벽에 잠 안 와서 끄적여 보는 연애 & 스킨십 생각",
      content:
        "결국 성인 관계에서 제일 중요한 건 테크닉이나 화려한 용어보다 서로 눈 맞추고 솔직하게 '좋다, 싫다' 말할 수 있는 신뢰인 것 같아요.\n\n괜히 인터넷 글 보고 무리하게 따라 하기보다, 지금 내 옆에 있는 사람 표정 한 번 더 보고 호흡 맞추는 게 최고라고 봅니다.\n다들 오늘 밤도 편안한 밤 보내세요!",
      authorId: null,
      guestPasswordHash: guestPinHash,
      likeCount: 21,
      viewCount: 154,
      comments: [
        {
          content: "공감합니다. 서로 편해야 진짜 좋은 시간이 되더라고요.",
          authorId: null,
          guestPasswordHash: guestPinHash,
          likeCount: 4,
        },
      ],
    },
  ];

  const existing = await prisma.storyPost.findMany({ select: { title: true } });
  const existingTitles = new Set(existing.map((e) => e.title.trim()));

  let inserted = 0;
  let skipped = 0;

  // Insert in reverse chronological order so #1 pinned and recent posts look natural
  for (let i = stories.length - 1; i >= 0; i--) {
    const item = stories[i];
    if (existingTitles.has(item.title.trim())) {
      console.log(`Skipped duplicate: ${item.title}`);
      skipped++;
      continue;
    }

    const createdAt = new Date(Date.now() - i * 1000 * 60 * 47);

    const post = await prisma.storyPost.create({
      data: {
        title: item.title,
        content: item.content,
        isPinned: Boolean(item.isPinned),
        isVisible: true,
        authorId: item.authorId,
        guestPasswordHash: item.guestPasswordHash,
        likeCount: item.likeCount,
        viewCount: item.viewCount,
        createdAt,
      },
    });

    if (item.comments && item.comments.length > 0) {
      for (let j = 0; j < item.comments.length; j++) {
        const c = item.comments[j];
        await prisma.storyComment.create({
          data: {
            postId: post.id,
            content: c.content,
            authorId: c.authorId,
            guestPasswordHash: c.guestPasswordHash,
            likeCount: c.likeCount,
            createdAt: new Date(createdAt.getTime() + (j + 1) * 1000 * 60 * 12),
          },
        });
      }
    }

    console.log(`Inserted: ${item.title}`);
    inserted++;
  }

  const total = await prisma.storyPost.count();
  console.log(`Done -> Inserted: ${inserted}, Skipped: ${skipped}, Total stories: ${total}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
