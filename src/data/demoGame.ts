import type { Game } from "../types/game";

export const demoGame: Game = {
  id: "office-life-simulator",

  title: "Office Life Simulator",

  description:
    "Trải nghiệm những tình huống khó xử tại quầy tiếp nhận hồ sơ. " +
    "Mỗi quyết định của bạn sẽ ảnh hưởng đến uy tín, áp lực " +
    "và kết quả cuối cùng.",

  startSceneId: "SC_01",

  // ==========================================
  // 1. GAME STATS
  // ==========================================

  stats: [
    {
      id: "reputation",
      name: "Uy tín",
      initialValue: 50,
      min: 0,
      max: 100,
    },
    {
      id: "stress",
      name: "Áp lực",
      initialValue: 20,
      min: 0,
      max: 100,
    },
  ],

  // ==========================================
  // 2. GAME SCENES
  // ==========================================

  scenes: [
    // ------------------------------------------
    // SC_01 - Tình huống bắt đầu
    // ------------------------------------------

    {
      id: "SC_01",

      title: "Người khách muốn chen hàng",

      description:
        "Bạn đang làm việc tại quầy tiếp nhận hồ sơ. " +
        "Bốn người dân đang xếp hàng chờ đến lượt. " +
        "Một người khách mới đến và đề nghị bạn xử lý " +
        "hồ sơ cho họ trước vì đang có việc gấp. " +
        "Bạn sẽ giải quyết tình huống này như thế nào?",

      media: {
        type: "video",
        url: "/videos/intro.mp4",
      },
      interaction: {
        trigger: "timestamp",
        timestamp: 5,
      },

      choices: [
        {
          id: "C01_A",

          text: "Đồng ý ưu tiên người khách đến sau",

          nextSceneId: "SC_02A",

          effects: {
            reputation: -10,
            stress: 10,
          },
        },
        {
          id: "C01_B",

          text: "Lịch sự yêu cầu khách chờ đúng lượt",

          nextSceneId: "SC_02B",

          effects: {
            reputation: 10,
            stress: 5,
          },
        },
      ],
    },

    // ------------------------------------------
    // SC_02A - Người dân phản đối
    // ------------------------------------------

    {
      id: "SC_02A",

      title: "Bốn người dân phản đối",

      description:
        "Sau khi bạn đồng ý ưu tiên người khách đến sau, " +
        "bốn người đang xếp hàng bắt đầu phản đối. " +
        "Họ cho rằng cách giải quyết của bạn thiếu công bằng. " +
        "Không khí tại quầy tiếp nhận trở nên căng thẳng. " +
        "Bạn sẽ làm gì để giải quyết sự bất bình này?",

      media: {
        type: "image",
        url: "/images/SC_02A.jpg",
      },

      waitForMediaEnd: false,

      choices: [
        {
          id: "C02_A",

          text:
            "Xin lỗi mọi người, giải thích và " + "khôi phục thứ tự phục vụ",

          nextSceneId: "END_01",

          effects: {
            reputation: 20,
            stress: -10,
          },
        },
        {
          id: "C02_B",

          text:
            "Khẳng định mình có quyền quyết định " +
            "và yêu cầu mọi người giữ trật tự",

          nextSceneId: "END_02",

          effects: {
            reputation: -20,
            stress: 20,
          },
        },
      ],
    },

    // ------------------------------------------
    // SC_02B - Người khách gây náo loạn
    // ------------------------------------------

    {
      id: "SC_02B",

      title: "Người khách gây náo loạn",

      description:
        "Bạn đã lịch sự yêu cầu người khách chờ đúng lượt. " +
        "Tuy nhiên, họ không hài lòng và bắt đầu lớn tiếng, " +
        "cho rằng bạn đang cố tình gây khó khăn. " +
        "Những người xung quanh chú ý đến cuộc tranh cãi. " +
        "Bạn sẽ xử lý tình huống này như thế nào?",

      media: {
        type: "image",
        url: "/images/SC_02B.jpg",
      },

      waitForMediaEnd: false,

      choices: [
        {
          id: "C03_A",

          text:
            "Giữ bình tĩnh, mời khách trao đổi riêng " +
            "và nhờ đồng nghiệp hỗ trợ",

          nextSceneId: "END_03",

          effects: {
            reputation: 20,
            stress: -10,
          },
        },
        {
          id: "C03_B",

          text: "Lớn tiếng đáp trả và yêu cầu " + "người khách rời khỏi quầy",

          nextSceneId: "END_04",

          effects: {
            reputation: -20,
            stress: 25,
          },
        },
      ],
    },
  ],

  // ==========================================
  // 3. GAME ENDINGS
  // ==========================================

  endings: [
    // ------------------------------------------
    // END_01 - Rank A
    // ------------------------------------------

    {
      id: "END_01",

      title: "Người cán bộ thấu cảm",

      rank: "A",

      description:
        "Bạn nhận ra quyết định ban đầu chưa phù hợp " +
        "và chủ động xin lỗi những người đang chờ. " +
        "Sau khi giải thích rõ ràng và khôi phục thứ tự " +
        "phục vụ, tình hình dần ổn định. " +
        "Mọi người ghi nhận thái độ cầu thị của bạn.",

      lesson:
        "Sự linh hoạt trong công việc cần đi đôi với " +
        "tính công bằng và minh bạch. " +
        "Biết nhận lỗi, lắng nghe và điều chỉnh cách xử lý " +
        "sẽ giúp duy trì niềm tin của người dân.",

      media: {
        type: "image",
        url: "/images/END_01.jpg",
      },
    },

    // ------------------------------------------
    // END_02 - Rank D
    // ------------------------------------------

    {
      id: "END_02",

      title: "Khủng hoảng truyền thông",

      rank: "D",

      description:
        "Thái độ áp đặt khiến những người đang chờ " +
        "ngày càng bất bình. " +
        "Một người ghi lại cuộc tranh cãi và chia sẻ " +
        "lên mạng xã hội. " +
        "Sự việc gây ảnh hưởng tiêu cực đến uy tín " +
        "của cá nhân bạn và cơ quan.",

      lesson:
        "Quyền hạn luôn đi kèm trách nhiệm. " +
        "Cần giải quyết công việc dựa trên quy định, " +
        "sự công bằng và thái độ tôn trọng. " +
        "Ứng xử thiếu chuyên nghiệp có thể làm " +
        "mất niềm tin của cộng đồng.",

      media: {
        type: "image",
        url: "/images/END_02.jpg",
      },
    },

    // ------------------------------------------
    // END_03 - Rank S
    // ------------------------------------------

    {
      id: "END_03",

      title: "Bậc thầy xử lý khủng hoảng",

      rank: "S",

      description:
        "Bạn giữ bình tĩnh trước phản ứng gay gắt " +
        "của người khách. " +
        "Bằng cách lắng nghe, giải thích quy trình " +
        "và phối hợp với đồng nghiệp, " +
        "bạn đã giải quyết xung đột một cách chuyên nghiệp. " +
        "Người khách hiểu vấn đề và đồng ý hợp tác.",

      lesson:
        "Lắng nghe tích cực, kiểm soát cảm xúc " +
        "và giao tiếp chuyên nghiệp là những kỹ năng " +
        "quan trọng khi xử lý tình huống khó. " +
        "Sự phối hợp với đồng nghiệp giúp tìm ra " +
        "giải pháp hiệu quả và duy trì môi trường làm việc tích cực.",

      media: {
        type: "image",
        url: "/images/END_03.jpg",
      },
    },

    // ------------------------------------------
    // END_04 - Rank C
    // ------------------------------------------

    {
      id: "END_04",

      title: "Hỗn chiến nơi công sở",

      rank: "C",

      description:
        "Bạn mất bình tĩnh và lớn tiếng đáp trả người khách. " +
        "Cuộc tranh cãi nhanh chóng trở nên căng thẳng, " +
        "buộc đồng nghiệp và nhân viên bảo vệ phải can thiệp. " +
        "Hoạt động tại quầy tiếp nhận bị gián đoạn.",

      lesson:
        "Kiểm soát cảm xúc là một kỹ năng thiết yếu " +
        "trong môi trường phục vụ công chúng. " +
        "Không nên đáp trả sự tức giận bằng thái độ nóng nảy. " +
        "Hãy ưu tiên đối thoại bình tĩnh và tìm kiếm " +
        "sự hỗ trợ phù hợp khi cần thiết.",

      media: {
        type: "image",
        url: "/images/END_04.jpg",
      },
    },
  ],
};
