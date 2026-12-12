((root, factory) => {
  const questionData = factory();
  if (typeof module === "object" && module.exports) module.exports = questionData;
  else root.studyMapQuestionBank = questionData;
})(typeof window === "undefined" ? globalThis : window, () => {
  const nganHangCauHoi = {
  6: {
    toan: [
      { question: "Tính $\\frac{3}{4}+\\frac{1}{8}$.", options: ["$\\frac{4}{12}$", "$\\frac{7}{8}$", "$\\frac{1}{2}$", "$\\frac{5}{8}$"], answer: 1, topic: "Phân số", explanation: "$\\frac{3}{4}=\\frac{6}{8}$, vậy tổng là $\\frac{7}{8}$." },
      { question: "Hình chữ nhật dài $8\\,\\text{cm}$, rộng $5\\,\\text{cm}$. Chu vi bằng bao nhiêu?", options: ["$13\\,\\text{cm}$", "$26\\,\\text{cm}$", "$40\\,\\text{cm}$", "$80\\,\\text{cm}$"], answer: 1, topic: "Hình học", explanation: "$P=2(8+5)=26\\,\\text{cm}$." },
      { question: "Tìm số tự nhiên nhỏ nhất khác $0$ chia hết cho cả $6$ và $8$.", options: ["$12$", "$18$", "$24$", "$48$"], answer: 2, topic: "Bội chung", challenge: true, explanation: "$\\operatorname{BCNN}(6,8)=24$." },
      { question: "Tính giá trị biểu thức $18-2\\times(3+4)$.", options: ["$4$", "$16$", "$28$", "$112$"], answer: 0, topic: "Thứ tự thực hiện phép tính", explanation: "Tính trong ngoặc trước: $18-2\\times7=18-14=4$." },
      { question: "Hình vuông có chu vi $36\\,\\text{cm}$. Diện tích bằng bao nhiêu?", options: ["$9\\,\\text{cm}^2$", "$36\\,\\text{cm}^2$", "$72\\,\\text{cm}^2$", "$81\\,\\text{cm}^2$"], answer: 3, topic: "Chu vi và diện tích", challenge: true, explanation: "Cạnh là $36:4=9\\,\\text{cm}$, diện tích là $9^2=81\\,\\text{cm}^2$." }
    ],
    khtn: [
      { question: "Cơ quan nào của cây chủ yếu thực hiện quá trình quang hợp?", options: ["Rễ", "Thân gỗ", "Lá", "Hoa"], answer: 2, topic: "Quang hợp", listenText: "Cơ quan nào của cây chủ yếu thực hiện quá trình quang hợp?", explanation: "Lá có diệp lục, hấp thụ ánh sáng để thực hiện quang hợp." },
      { question: "Đơn vị cơ bản dùng để đo độ dài là gì?", options: ["Mét", "Lít", "Kilôgam", "Giây"], answer: 0, topic: "Đo lường", listenText: "Đơn vị cơ bản dùng để đo độ dài là gì?", explanation: "Mét, kí hiệu m, là đơn vị đo độ dài." },
      { question: "Một vật có khối lượng $200\\,\\text{g}$ và thể tích $50\\,\\text{cm}^3$. Khối lượng riêng của vật là bao nhiêu?", options: ["$0{,}25\\,\\text{g/cm}^3$", "$4\\,\\text{g/cm}^3$", "$250\\,\\text{g/cm}^3$", "$10\\,000\\,\\text{g/cm}^3$"], answer: 1, topic: "Khối lượng riêng", challenge: true, listenText: "Một vật có khối lượng hai trăm gam và thể tích năm mươi xăng-ti-mét khối. Khối lượng riêng của vật là bao nhiêu?", explanation: "$D=\\frac{m}{V}=\\frac{200}{50}=4\\,\\text{g/cm}^3$." },
      { question: "Chất nào dưới đây là chất tinh khiết?", options: ["Nước cất", "Nước biển", "Không khí", "Nước đường"], answer: 0, topic: "Chất tinh khiết và hỗn hợp", listenText: "Chất nào là chất tinh khiết: nước cất, nước biển, không khí hay nước đường?", explanation: "Nước cất chỉ gồm một chất; nước biển, không khí và nước đường là hỗn hợp." },
      { question: "Một mẫu đá có khối lượng $78\\,\\text{g}$, thể tích $30\\,\\text{cm}^3$. Khối lượng riêng là bao nhiêu?", options: ["$2{,}6\\,\\text{g/cm}^3$", "$3{,}9\\,\\text{g/cm}^3$", "$48\\,\\text{g/cm}^3$", "$2\\,340\\,\\text{g/cm}^3$"], answer: 0, topic: "Khối lượng riêng", challenge: true, listenText: "Một mẫu đá có khối lượng bảy mươi tám gam, thể tích ba mươi xăng-ti-mét khối. Khối lượng riêng bằng bao nhiêu?", explanation: "$D=\\frac{78}{30}=2{,}6\\,\\text{g/cm}^3$." }
    ],
    anh: [
      { question: "Chọn dạng đúng: She ___ to school every morning.", options: ["go", "goes", "going", "went"], answer: 1, topic: "Hiện tại đơn", skill: "doc", explanation: "Chủ ngữ ngôi thứ ba số ít ở hiện tại đơn nên động từ thêm -s/-es." },
      { question: "Từ nào có nghĩa là “thư viện”?", options: ["Museum", "Hospital", "Library", "Station"], answer: 2, topic: "Từ vựng trường học", skill: "doc", explanation: "Library có nghĩa là thư viện." },
      { question: "Nghe và chọn hoạt động Nam làm vào Chủ nhật.", options: ["He plays football.", "He visits his grandparents.", "He watches TV.", "He does his homework."], answer: 1, topic: "Nghe hiểu", skill: "nghe", challenge: true, listenText: "Nam is busy on Saturday. On Sunday, he visits his grandparents in the countryside.", explanation: "Bài nghe cho biết Chủ nhật Nam đến thăm ông bà ở quê." },
      { question: "Chọn từ đúng: There ___ two books on the desk.", options: ["is", "are", "am", "be"], answer: 1, topic: "There is / There are", skill: "doc", challenge: true, explanation: "Danh từ số nhiều two books đi với There are." },
      { question: "Nghe đoạn hội thoại và chọn món Anna gọi.", options: ["A sandwich", "A bowl of soup", "A salad", "A glass of milk"], answer: 2, topic: "Nghe hiểu ở quán ăn", skill: "nghe", listenText: "Waiter: What would you like, Anna? Anna: A salad, please. And a glass of water.", explanation: "Anna gọi món salad." },
      { question: "Nói câu tiếng Anh có nghĩa: “Mình thường đọc sách sau giờ học.”", options: ["I usually read books after school.", "I am read books after school.", "I reads usually book after school.", "I read usually after school books."], answer: 0, topic: "Nói về thói quen", skill: "noi", challenge: true, speaking: "I usually read books after school.", explanation: "Dùng hiện tại đơn để nói về thói quen; trạng từ usually đứng trước động từ thường." }
    ]
  },
  7: {
    toan: [
      { question: "Tính $(-8)+13$.", options: ["$-21$", "$-5$", "$5$", "$21$"], answer: 2, topic: "Số nguyên", explanation: "$13-8=5$ và kết quả mang dấu dương." },
      { question: "Hai đại lượng $x$ và $y$ tỉ lệ thuận. Khi $x=2$ thì $y=6$. Khi $x=5$ thì $y$ bằng bao nhiêu?", options: ["$9$", "$12$", "$15$", "$30$"], answer: 2, topic: "Tỉ lệ thuận", explanation: "Hệ số tỉ lệ là $6:2=3$, nên $y=3\\times5=15$." },
      { question: "Một tam giác có ba góc tỉ lệ với $2:3:4$. Góc lớn nhất bằng bao nhiêu?", options: ["$40^\\circ$", "$60^\\circ$", "$80^\\circ$", "$100^\\circ$"], answer: 2, topic: "Góc và tam giác", challenge: true, explanation: "Mỗi phần là $180^\\circ:(2+3+4)=20^\\circ$. Góc lớn nhất bằng $4\\times20^\\circ=80^\\circ$." },
      { question: "Tìm $x$ biết $\\frac{x}{3}=\\frac{8}{12}$.", options: ["$x=1$", "$x=2$", "$x=3$", "$x=4$"], answer: 1, topic: "Đại lượng tỉ lệ", explanation: "$\\frac{8}{12}=\\frac{2}{3}$ nên $\\frac{x}{3}=\\frac{2}{3}$ và $x=2$." },
      { question: "Ba đội trồng được tổng cộng $84$ cây. Số cây ba đội trồng tỉ lệ $2:3:7$. Đội trồng nhiều nhất trồng bao nhiêu cây?", options: ["$14$", "$21$", "$42$", "$49$"], answer: 3, topic: "Tỉ lệ thức", challenge: true, explanation: "Tổng số phần là $12$, mỗi phần ứng với $84:12=7$ cây. Đội nhiều nhất trồng $7\\times7=49$ cây." }
    ],
    khtn: [
      { question: "Một người đi được $120\\,\\text{m}$ trong $20\\,\\text{s}$. Tốc độ là bao nhiêu?", options: ["$6\\,\\text{m/s}$", "$20\\,\\text{m/s}$", "$100\\,\\text{m/s}$", "$2\\,400\\,\\text{m/s}$"], answer: 0, topic: "Tốc độ", listenText: "Một người đi được một trăm hai mươi mét trong hai mươi giây. Tốc độ của người đó là bao nhiêu?", explanation: "$v=\\frac{s}{t}=\\frac{120}{20}=6\\,\\text{m/s}$." },
      { question: "Âm thanh truyền được qua những môi trường nào?", options: ["Chỉ chất rắn", "Chỉ chất lỏng", "Chất rắn, lỏng và khí", "Chân không"], answer: 2, topic: "Âm thanh", listenText: "Âm thanh truyền được qua những môi trường nào?", explanation: "Âm truyền qua chất rắn, chất lỏng và chất khí; không truyền được trong chân không." },
      { question: "Một xe đi $150\\,\\text{m}$ trong $10\\,\\text{s}$, sau đó đi tiếp $100\\,\\text{m}$ trong $10\\,\\text{s}$. Tốc độ trung bình là bao nhiêu?", options: ["$10\\,\\text{m/s}$", "$12{,}5\\,\\text{m/s}$", "$15\\,\\text{m/s}$", "$25\\,\\text{m/s}$"], answer: 1, topic: "Tốc độ trung bình", challenge: true, listenText: "Một xe đi một trăm năm mươi mét trong mười giây, sau đó đi tiếp một trăm mét trong mười giây. Tốc độ trung bình là bao nhiêu?", explanation: "$v_{tb}=\\frac{150+100}{10+10}=12{,}5\\,\\text{m/s}$." },
      { question: "Nhiệt kế trong lớp chỉ $28^\\circ\\text{C}$. Đại lượng nào đang được đo?", options: ["Nhiệt độ", "Khối lượng", "Thời gian", "Độ dài"], answer: 0, topic: "Đo nhiệt độ", listenText: "Nhiệt kế trong lớp chỉ hai mươi tám độ C. Đại lượng nào đang được đo?", explanation: "Nhiệt kế dùng để đo nhiệt độ; độ C là đơn vị thường dùng để ghi nhiệt độ." },
      { question: "Một vật chuyển động đều với tốc độ $4\\,\\text{m/s}$ trong $30\\,\\text{s}$. Quãng đường vật đi được là bao nhiêu?", options: ["$7{,}5\\,\\text{m}$", "$26\\,\\text{m}$", "$120\\,\\text{m}$", "$240\\,\\text{m}$"], answer: 2, topic: "Quãng đường và tốc độ", challenge: true, listenText: "Một vật chuyển động đều với tốc độ bốn mét trên giây trong ba mươi giây. Quãng đường vật đi được là bao nhiêu?", explanation: "$s=v\\times t=4\\times30=120\\,\\text{m}$." }
    ],
    anh: [
      { question: "Chọn dạng đúng: We ___ a movie last night.", options: ["watch", "watches", "watched", "are watching"], answer: 2, topic: "Quá khứ đơn", skill: "doc", explanation: "Last night chỉ thời điểm quá khứ nên dùng quá khứ đơn: watched." },
      { question: "A train is usually ___ than a bicycle.", options: ["fast", "faster", "fastest", "more fast"], answer: 1, topic: "So sánh hơn", skill: "doc", explanation: "So sánh hơn của tính từ ngắn fast là faster." },
      { question: "Nghe thông báo và chọn giờ chuyến tàu đến.", options: ["8:15", "8:30", "8:45", "9:00"], answer: 2, topic: "Nghe số và giờ", skill: "nghe", challenge: true, listenText: "Attention, please. The train from Da Nang will arrive at platform two at a quarter to nine.", explanation: "A quarter to nine là 8 giờ 45 phút." },
      { question: "Chọn từ đúng: My sister ___ the piano every evening.", options: ["practice", "practises", "practising", "practised"], answer: 1, topic: "Hiện tại đơn", skill: "doc", challenge: true, explanation: "My sister là ngôi thứ ba số ít, nên động từ thêm -s: practises." },
      { question: "Nghe và chọn nơi hai người sẽ gặp nhau.", options: ["At the bus stop", "At the library", "At the sports centre", "At the station"], answer: 1, topic: "Nghe chỉ địa điểm", skill: "nghe", listenText: "Let's meet at the library after school. I will wait for you near the front door.", explanation: "Hai người hẹn gặp tại thư viện." },
      { question: "Nói câu tiếng Anh có nghĩa: “Hôm qua chúng tôi thăm bảo tàng.”", options: ["We visit the museum yesterday.", "We visited the museum yesterday.", "We are visit the museum yesterday.", "We visits the museum yesterday."], answer: 1, topic: "Nói về hoạt động quá khứ", skill: "noi", challenge: true, speaking: "We visited the museum yesterday.", explanation: "Yesterday chỉ quá khứ nên dùng visited." }
    ]
  },
  8: {
    toan: [
      { question: "Giải phương trình $2x+3=11$.", options: ["$x=3$", "$x=4$", "$x=7$", "$x=14$"], answer: 1, topic: "Phương trình bậc nhất", explanation: "$2x=11-3=8$, suy ra $x=4$." },
      { question: "Tam giác vuông có hai cạnh góc vuông dài $6\\,\\text{cm}$ và $8\\,\\text{cm}$. Cạnh huyền dài bao nhiêu?", options: ["$10\\,\\text{cm}$", "$12\\,\\text{cm}$", "$14\\,\\text{cm}$", "$48\\,\\text{cm}$"], answer: 0, topic: "Định lý Pythagore", listenText: "Tam giác vuông có hai cạnh góc vuông dài sáu xăng-ti-mét và tám xăng-ti-mét. Cạnh huyền dài bao nhiêu?", explanation: "Theo định lý Pythagore, cạnh huyền bằng $\\sqrt{6^2+8^2}=10\\,\\text{cm}$." },
      { question: "Phân tích đa thức $x^2-9$ thành nhân tử.", options: ["$(x-9)(x+1)$", "$(x-3)^2$", "$(x-3)(x+3)$", "$(x-9)^2$"], answer: 2, topic: "Hằng đẳng thức", challenge: true, explanation: "$x^2-9=x^2-3^2=(x-3)(x+3)$." },
      { question: "Rút gọn biểu thức $\\frac{x^2-4}{x-2}$ với điều kiện $x\\ne2$.", options: ["$x-2$", "$x+2$", "$x^2+2$", "$1$"], answer: 1, topic: "Phân thức đại số", explanation: "$x^2-4=(x-2)(x+2)$, rút gọn được $x+2$." },
      { question: "Tam giác vuông có cạnh huyền $13\\,\\text{cm}$ và một cạnh góc vuông $5\\,\\text{cm}$. Cạnh góc vuông còn lại dài bao nhiêu?", options: ["$8\\,\\text{cm}$", "$10\\,\\text{cm}$", "$12\\,\\text{cm}$", "$18\\,\\text{cm}$"], answer: 2, topic: "Định lý Pythagore", challenge: true, explanation: "Theo định lý Pythagore, cạnh còn lại là $\\sqrt{13^2-5^2}=\\sqrt{144}=12\\,\\text{cm}$." }
    ],
    khtn: [
      { question: "Lực $100\\,\\text{N}$ tác dụng lên diện tích $2\\,\\text{m}^2$. Áp suất bằng bao nhiêu?", options: ["$50\\,\\text{Pa}$", "$100\\,\\text{Pa}$", "$200\\,\\text{Pa}$", "$500\\,\\text{Pa}$"], answer: 0, topic: "Áp suất", listenText: "Một lực một trăm niu-tơn tác dụng lên diện tích hai mét vuông. Áp suất bằng bao nhiêu?", explanation: "$p=\\frac{F}{S}=\\frac{100}{2}=50\\,\\text{Pa}$." },
      { question: "Dung dịch có $\\text{pH}<7$ thường có tính chất nào?", options: ["Có tính axit", "Có tính bazơ", "Trung tính", "Không thể xác định"], answer: 0, topic: "Axit và bazơ", listenText: "Dung dịch có pH nhỏ hơn bảy thường có tính chất nào?", explanation: "Dung dịch có pH nhỏ hơn 7 thường có tính axit." },
      { question: "Một vật có khối lượng $540\\,\\text{g}$, thể tích $200\\,\\text{cm}^3$. Khối lượng riêng là bao nhiêu?", options: ["$0{,}27\\,\\text{g/cm}^3$", "$2{,}7\\,\\text{g/cm}^3$", "$27\\,\\text{g/cm}^3$", "$108\\,000\\,\\text{g/cm}^3$"], answer: 1, topic: "Khối lượng riêng", challenge: true, listenText: "Một vật có khối lượng năm trăm bốn mươi gam, thể tích hai trăm xăng-ti-mét khối. Khối lượng riêng là bao nhiêu?", explanation: "$D=\\frac{m}{V}=\\frac{540}{200}=2{,}7\\,\\text{g/cm}^3$." },
      { question: "Dòng điện có cường độ $2\\,\\text{A}$ chạy qua điện trở $5\\,\\Omega$. Hiệu điện thế là bao nhiêu?", options: ["$2{,}5\\,\\text{V}$", "$7\\,\\text{V}$", "$10\\,\\text{V}$", "$25\\,\\text{V}$"], answer: 2, topic: "Định luật Ohm", listenText: "Dòng điện có cường độ hai ampe chạy qua điện trở năm ôm. Hiệu điện thế là bao nhiêu?", explanation: "Theo định luật Ohm, $U=IR=2\\times5=10\\,\\text{V}$." },
      { question: "Một lực $60\\,\\text{N}$ tác dụng lên diện tích $0{,}2\\,\\text{m}^2$. Áp suất bằng bao nhiêu?", options: ["$12\\,\\text{Pa}$", "$120\\,\\text{Pa}$", "$300\\,\\text{Pa}$", "$3\\,000\\,\\text{Pa}$"], answer: 2, topic: "Áp suất", challenge: true, listenText: "Một lực sáu mươi niu-tơn tác dụng lên diện tích không phẩy hai mét vuông. Áp suất bằng bao nhiêu?", explanation: "$p=\\frac{F}{S}=\\frac{60}{0{,}2}=300\\,\\text{Pa}$." }
    ],
    anh: [
      { question: "Chọn dạng đúng: I ___ my homework already.", options: ["finish", "finished", "have finished", "am finishing"], answer: 2, topic: "Hiện tại hoàn thành", skill: "doc", explanation: "Already thường đi với hiện tại hoàn thành: have/has + quá khứ phân từ." },
      { question: "This book is ___ than that one.", options: ["interesting", "interestinger", "more interesting", "most interesting"], answer: 2, topic: "So sánh hơn", skill: "doc", explanation: "Interesting là tính từ dài, dùng more + tính từ trong so sánh hơn." },
      { question: "Nghe và chọn lý do Mai không đến buổi dã ngoại.", options: ["She is ill.", "She has to help her mother.", "She missed the bus.", "She has an exam."], answer: 1, topic: "Nghe hiểu", skill: "nghe", challenge: true, listenText: "Mai wanted to join the class picnic, but she has to help her mother prepare for a family celebration.", explanation: "Mai không đi được vì phải giúp mẹ chuẩn bị cho buổi sum họp gia đình." },
      { question: "Chọn dạng đúng: They ___ in this town since 2020.", options: ["live", "lived", "have lived", "are living"], answer: 2, topic: "Hiện tại hoàn thành", skill: "doc", challenge: true, explanation: "Since 2020 diễn tả hành động bắt đầu trong quá khứ và còn tiếp diễn, dùng hiện tại hoàn thành." },
      { question: "Nghe và chọn thời gian câu lạc bộ bắt đầu.", options: ["At 3:00", "At 3:15", "At 3:30", "At 4:00"], answer: 2, topic: "Nghe số và giờ", skill: "nghe", listenText: "The English club meets every Friday. Please come to room twelve at half past three.", explanation: "Half past three là 3 giờ 30." },
      { question: "Nói câu tiếng Anh có nghĩa: “Nếu trời mưa, chúng tôi sẽ ở nhà.”", options: ["If it rains, we will stay at home.", "If it will rain, we stay at home.", "If it rained, we will stay home.", "If it rains, we stayed at home."], answer: 0, topic: "Nói câu điều kiện", skill: "noi", challenge: true, speaking: "If it rains, we will stay at home.", explanation: "Câu điều kiện loại 1 dùng hiện tại đơn sau if và will ở mệnh đề chính." }
    ]
  },
  9: {
    toan: [
      { question: "Phương trình $x^2-5x+6=0$ có hai nghiệm là gì?", options: ["$x=1$ và $x=6$", "$x=2$ và $x=3$", "$x=-2$ và $x=-3$", "$x=0$ và $x=5$"], answer: 1, topic: "Phương trình bậc hai", explanation: "$x^2-5x+6=(x-2)(x-3)$, nên $x=2$ hoặc $x=3$." },
      { question: "Đường tròn bán kính $3\\,\\text{cm}$ có diện tích bằng bao nhiêu?", options: ["$6\\pi\\,\\text{cm}^2$", "$9\\pi\\,\\text{cm}^2$", "$12\\pi\\,\\text{cm}^2$", "$18\\pi\\,\\text{cm}^2$"], answer: 1, topic: "Đường tròn", listenText: "Đường tròn bán kính ba xăng-ti-mét có diện tích bằng bao nhiêu?", explanation: "$S=\\pi r^2=\\pi\\times3^2=9\\pi\\,\\text{cm}^2$." },
      { question: "Đường thẳng $y=2x+1$ cắt parabol $y=x^2$ tại hai điểm có hoành độ nào?", options: ["$x=1,2$", "$x=1+\\sqrt{2},\\ 1-\\sqrt{2}$", "$x=2,-1$", "$x=0,2$"], answer: 1, topic: "Giao điểm đường thẳng và parabol", challenge: true, explanation: "Giải $x^2=2x+1$, ta được $x=1\\pm\\sqrt{2}$." },
      { question: "Đồ thị hàm số $y=-2x+5$ cắt trục tung tại điểm nào?", options: ["$(0,-2)$", "$(0,5)$", "$(5,0)$", "$(-2,0)$"], answer: 1, topic: "Hàm số bậc nhất", explanation: "Cho $x=0$ thì $y=5$, nên đồ thị cắt trục tung tại $(0,5)$." },
      { question: "Tìm $m$ để phương trình $x^2-4x+m=0$ có nghiệm kép.", options: ["$m=2$", "$m=4$", "$m=8$", "$m=16$"], answer: 1, topic: "Phương trình bậc hai", challenge: true, explanation: "Phương trình có nghiệm kép khi $\\Delta=16-4m=0$, suy ra $m=4$." }
    ],
    khtn: [
      { question: "Đặt hiệu điện thế $12\\,\\text{V}$ vào điện trở $4\\,\\Omega$. Cường độ dòng điện bằng bao nhiêu?", options: ["$0{,}3\\,\\text{A}$", "$3\\,\\text{A}$", "$8\\,\\text{A}$", "$48\\,\\text{A}$"], answer: 1, topic: "Định luật Ohm", listenText: "Đặt hiệu điện thế mười hai vôn vào điện trở bốn ôm. Cường độ dòng điện bằng bao nhiêu?", explanation: "Theo định luật Ohm, $I=\\frac{U}{R}=\\frac{12}{4}=3\\,\\text{A}$." },
      { question: "Trong phép lai $Aa\\times Aa$, xác suất đời con có kiểu gen $aa$ là bao nhiêu?", options: ["$0\\%$", "$25\\%$", "$50\\%$", "$75\\%$"], answer: 1, topic: "Di truyền Mendel", listenText: "Trong phép lai A lớn a nhân A lớn a, xác suất đời con có kiểu gen a a là bao nhiêu phần trăm?", explanation: "Tỉ lệ kiểu gen là $1AA:2Aa:1aa$, nên $aa$ chiếm $\\frac{1}{4}=25\\%$." },
      { question: "Hai điện trở $R_1=6\\,\\Omega$ và $R_2=3\\,\\Omega$ mắc song song. Điện trở tương đương bằng bao nhiêu?", options: ["$2\\,\\Omega$", "$3\\,\\Omega$", "$9\\,\\Omega$", "$18\\,\\Omega$"], answer: 0, topic: "Mạch điện song song", challenge: true, listenText: "Hai điện trở sáu ôm và ba ôm mắc song song. Điện trở tương đương bằng bao nhiêu?", explanation: "$\\frac{1}{R_{tđ}}=\\frac{1}{6}+\\frac{1}{3}=\\frac{1}{2}$, do đó $R_{tđ}=2\\,\\Omega$." },
      { question: "Một vật có khối lượng $2\\,\\text{kg}$ được nâng lên cao $3\\,\\text{m}$. Lấy $g=10\\,\\text{N/kg}$. Thế năng trọng trường của vật là bao nhiêu?", options: ["$6\\,\\text{J}$", "$15\\,\\text{J}$", "$60\\,\\text{J}$", "$600\\,\\text{J}$"], answer: 2, topic: "Cơ năng", listenText: "Một vật khối lượng hai ki-lô-gam được nâng cao ba mét. Lấy gia tốc trọng trường mười niu-tơn trên ki-lô-gam. Thế năng bằng bao nhiêu?", explanation: "$W_t=mgh=2\\times10\\times3=60\\,\\text{J}$." },
      { question: "Vật sáng đặt cách thấu kính hội tụ $30\\,\\text{cm}$, ảnh thật hiện cách kính $60\\,\\text{cm}$. Tiêu cự thấu kính bằng bao nhiêu?", options: ["$10\\,\\text{cm}$", "$15\\,\\text{cm}$", "$20\\,\\text{cm}$", "$30\\,\\text{cm}$"], answer: 2, topic: "Thấu kính hội tụ", challenge: true, listenText: "Vật đặt cách thấu kính hội tụ ba mươi xăng-ti-mét, ảnh thật cách kính sáu mươi xăng-ti-mét. Tiêu cự kính bằng bao nhiêu?", explanation: "$\\frac{1}{f}=\\frac{1}{30} + \\frac{1}{60}=\\frac{1}{20}$, nên $f=20\\,\\text{cm}$." }
    ],
    anh: [
      { question: "If it rains tomorrow, we ___ at home.", options: ["stay", "stayed", "will stay", "would stay"], answer: 2, topic: "Câu điều kiện loại 1", skill: "doc", explanation: "Câu điều kiện loại 1: If + hiện tại đơn, mệnh đề chính dùng will + động từ nguyên mẫu." },
      { question: "Chọn câu bị động đúng: “They built this bridge in 2020.”", options: ["This bridge is built in 2020.", "This bridge was built in 2020.", "This bridge built in 2020.", "This bridge has build in 2020."], answer: 1, topic: "Câu bị động", skill: "doc", challenge: true, explanation: "Quá khứ đơn ở thể bị động dùng was/were + quá khứ phân từ." },
      { question: "Nghe và chọn người nói sẽ làm gì vào cuối tuần.", options: ["Visit a museum.", "Study for a test.", "Go camping.", "Stay with a cousin."], answer: 2, topic: "Nghe hiểu", skill: "nghe", challenge: true, listenText: "I have finished my project, so this weekend I am going camping with my classmates near the lake.", explanation: "Người nói sẽ đi cắm trại với các bạn cùng lớp." },
      { question: "Chọn dạng đúng: The new sports centre ___ next year.", options: ["will open", "will be opened", "opened", "has opening"], answer: 1, topic: "Câu bị động", skill: "doc", explanation: "Câu bị động tương lai đơn có dạng will be + quá khứ phân từ." },
      { question: "Nghe và chọn tài liệu cần mang đến buổi họp.", options: ["A map", "A permission form", "A notebook", "A photograph"], answer: 1, topic: "Nghe hiểu thông báo", skill: "nghe", listenText: "Before the school trip meeting, please bring your signed permission form. We will discuss the schedule and safety rules.", explanation: "Học sinh cần mang theo phiếu xin phép đã ký." },
      { question: "Nói câu tiếng Anh có nghĩa: “Nếu tôi có nhiều thời gian hơn, tôi sẽ học thêm một ngôn ngữ.”", options: ["If I have more time, I will learn another language.", "If I had more time, I would learn another language.", "If I would have time, I learn a language.", "If I had more time, I will learn another language."], answer: 1, topic: "Nói câu điều kiện loại 2", skill: "noi", challenge: true, speaking: "If I had more time, I would learn another language.", explanation: "Câu điều kiện loại 2 dùng quá khứ đơn sau if và would + động từ nguyên mẫu ở mệnh đề chính." }
    ]
  }
  };
  function taoCauTracNghiem(question, correct, distractors, topic, explanation, extra = {}) {
    const options = [...new Set([correct, ...distractors])].slice(0, 4);
    const fallbacks = ["Không có đáp án nào ở trên.", "Không đủ dữ kiện để kết luận.", "Tất cả đáp án trên."];
    while (options.length < 4) options.push(fallbacks[options.length - 1]);
    for (let index = options.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      [options[index], options[swap]] = [options[swap], options[index]];
    }
    return { question, options, answer: options.indexOf(correct), topic, explanation, ...extra };
  }
  
  function moRongToan(khoi) {
    const questions = [];
    for (let index = 0; index < 35; index += 1) {
      const type = index % 3;
      let question;
      let answer;
      let wrong;
      let topic;
      let explanation;
      if (khoi === "6" && type === 0) {
        const denominator = 5 + index;
        const numerator = 1 + (index % 3);
        const other = 1 + ((index + 1) % 3);
        const total = numerator + other;
        question = `Tính $\\frac{${numerator}}{${denominator}}+\\frac{${other}}{${denominator}}$.`;
        answer = `$\\frac{${total}}{${denominator}}$`;
        wrong = [`$\\frac{${total + 1}}{${denominator}}$`, `$\\frac{${total}}{${denominator + 1}}$`, `$\\frac{${numerator * other}}{${denominator}}$`];
        topic = "Cộng phân số";
        explanation = `Hai phân số cùng mẫu nên cộng tử số: $\\frac{${numerator}+${other}}{${denominator}}=\\frac{${total}}{${denominator}}$.`;
      } else if (khoi === "6" && type === 1) {
        const a = 10 + index;
        const b = 2 + (index % 5);
        const c = 3 + (index % 4);
        const result = a - b * c;
        question = `Tính $${a}-${b}\\times${c}$.`;
        answer = `$${result}$`;
        wrong = [`$${a - b + c}$`, `$${(a - b) * c}$`, `$${result + 2}$`];
        topic = "Thứ tự phép tính";
        explanation = `Thực hiện phép nhân trước: $${a}-${b * c}=${result}$.`;
      } else if (khoi === "6") {
        const length = 7 + index;
        const width = 2 + (index % 6);
        const perimeter = 2 * (length + width);
        question = `Hình chữ nhật dài $${length}\\,\\text{cm}$, rộng $${width}\\,\\text{cm}$. Chu vi bằng bao nhiêu?`;
        answer = `$${perimeter}\\,\\text{cm}$`;
        wrong = [`$${length + width}\\,\\text{cm}$`, `$${length * width}\\,\\text{cm}$`, `$${2 * length + width}\\,\\text{cm}$`];
        topic = "Chu vi hình chữ nhật";
        explanation = `$P=2(a+b)=2(${length}+${width})=${perimeter}\\,\\text{cm}$.`;
      } else if (khoi === "7" && type === 0) {
        const a = 9 + index;
        const b = 3 + (index % 7);
        const result = a - b;
        question = `Tính $(-${b})+${a}$.`;
        answer = `$${result}$`;
        wrong = [`$-${result}$`, `$${a + b}$`, `$${result + 1}$`];
        topic = "Cộng số nguyên";
        explanation = `Hai số khác dấu: $${a}-${b}=${result}$, lấy dấu của số có giá trị tuyệt đối lớn hơn.`;
      } else if (khoi === "7" && type === 1) {
        const factor = 2 + (index % 8);
        const x1 = 2 + (index % 5);
        const x2 = x1 + 3;
        const result = factor * x2;
        question = `Hai đại lượng tỉ lệ thuận, $y=${factor}x$. Tính $y$ khi $x=${x2}$.`;
        answer = `$${result}$`;
        wrong = [`$${result + factor}$`, `$${result + 1}$`, `$${result - factor}$`];
        topic = "Tỉ lệ thuận";
        explanation = `Thay $x=${x2}$ vào $y=${factor}x$: $y=${factor}\\times${x2}=${result}$.`;
      } else if (khoi === "7") {
        const ratios = [
          [1, 2, 3], [2, 3, 4], [3, 4, 5], [4, 5, 6], [5, 6, 7],
          [7, 8, 9], [9, 10, 11], [10, 11, 15], [14, 16, 15], [20, 25, 15], [30, 40, 20]
        ][Math.floor(index / 3) % 11];
        const parts = ratios;
        const largest = Math.max(...parts);
        const total = parts.reduce((sum, part) => sum + part, 0);
        const degree = 180 * largest / total;
        question = `Ba góc tam giác tỉ lệ $${parts[0]}:${parts[1]}:${parts[2]}$. Góc lớn nhất bằng bao nhiêu?`;
        answer = `$${degree}^\\circ$`;
        wrong = [`$${degree - 10}^\\circ$`, `$${degree + 10}^\\circ$`, `$${degree + 20}^\\circ$`];
        topic = "Góc trong tam giác";
        explanation = `Mỗi phần là $180^\\circ:${total}=${180 / total}^\\circ$; góc lớn nhất bằng $${largest}\\times${180 / total}=${degree}^\\circ$.`;
      } else if (khoi === "8" && type === 0) {
        const coefficient = 2 + (index % 6);
        const result = 2 + (index % 9);
        const constant = 3 + (index % 7);
        const right = coefficient * result + constant;
        question = `Giải phương trình $${coefficient}x+${constant}=${right}$.`;
        answer = `$x=${result}$`;
        wrong = [`$x=${result + 1}$`, `$x=${right - constant}$`, `$x=${result - 1}$`];
        topic = "Phương trình bậc nhất";
        explanation = `$${coefficient}x=${right}-${constant}=${coefficient * result}$, suy ra $x=${result}$.`;
      } else if (khoi === "8" && type === 1) {
        const scale = 10 + Math.floor(index / 3);
        const a = 3 * scale;
        const b = 4 * scale;
        const result = 5 * scale;
        question = `Tam giác vuông có hai cạnh góc vuông $${a}\\,\\text{cm}$ và $${b}\\,\\text{cm}$. Tính cạnh huyền.`;
        answer = `$${result}\\,\\text{cm}$`;
        wrong = [`$${a + b}\\,\\text{cm}$`, `$${result + scale}\\,\\text{cm}$`, `$${a + scale}\\,\\text{cm}$`];
        topic = "Định lý Pythagore";
        explanation = `Theo định lý Pythagore, $c=\\sqrt{${a}^2+${b}^2}=${result}\\,\\text{cm}$.`;
      } else if (khoi === "8") {
        const value = 4 + index;
        question = `Phân tích $x^2-${value * value}$ thành nhân tử.`;
        answer = `$(x-${value})(x+${value})$`;
        wrong = [`$(x-${value})^2$`, `$(x-${value * value})(x+1)$`, `$x(x-${value * value})$`];
        topic = "Hiệu hai bình phương";
        explanation = `$x^2-${value * value}=x^2-${value}^2=(x-${value})(x+${value})$.`;
      } else if (khoi === "9" && type === 0) {
        const root1 = 1 + index;
        const root2 = root1 + 2 + (index % 4);
        question = `Tìm nghiệm của phương trình $x^2-${root1 + root2}x+${root1 * root2}=0$.`;
        answer = `$x=${root1}$ hoặc $x=${root2}$`;
        wrong = [`$x=-${root1}$ hoặc $x=-${root2}$`, `$x=-${root1}$ hoặc $x=${root2}$`, `$x=${root1 + root2}$`];
        topic = "Phương trình bậc hai";
        explanation = `$x^2-${root1 + root2}x+${root1 * root2}=(x-${root1})(x-${root2})$, do đó hai nghiệm là $${root1}$ và $${root2}$.`;
      } else if (khoi === "9" && type === 1) {
        const a = 2 + (index % 6);
        const x = 1 + (index % 8);
        const b = 3 + (index % 7);
        const result = a * x + b;
        question = `Cho hàm số $y=${a}x+${b}$. Tính $y$ khi $x=${x}$.`;
        answer = `$${result}$`;
        wrong = [`$${result - 1}$`, `$${result - 2}$`, `$${result - 3}$`];
        topic = "Hàm số bậc nhất";
        explanation = `Thay $x=${x}$: $y=${a}\\times${x}+${b}=${result}$.`;
      } else {
        const radius = 2 + index;
        question = `Hình tròn bán kính $${radius}\\,\\text{cm}$ có diện tích bao nhiêu?`;
        answer = `$${radius * radius}\\pi\\,\\text{cm}^2$`;
        wrong = [`$${2 * radius}\\pi\\,\\text{cm}^2$`, `$${radius * radius}\\,\\text{cm}^2$`, `$${radius * radius + radius}\\pi\\,\\text{cm}^2$`];
        topic = "Diện tích hình tròn";
        explanation = `$S=\\pi r^2=\\pi\\times${radius}^2=${radius * radius}\\pi\\,\\text{cm}^2$.`;
      }
      questions.push(taoCauTracNghiem(question, answer, wrong, topic, explanation, {
        challenge: index % 5 === 4
      }));
    }
    return questions.concat(moRongHinhHocToan(khoi));
  }

  function moRongHinhHocToan(khoi) {
    const questionsByGrade = {
      "6": [
        ["Một hình vuông có cạnh 9 cm. Chu vi hình vuông là bao nhiêu?", "36 cm", ["18 cm", "81 cm", "40 cm"], "Chu vi hình vuông", "Chu vi bằng 4 lần cạnh: 4 × 9 = 36 cm."],
        ["Tam giác có độ dài ba cạnh lần lượt là 6 cm, 8 cm và 11 cm. Chu vi bằng bao nhiêu?", "25 cm", ["19 cm", "48 cm", "26 cm"], "Chu vi tam giác", "Chu vi bằng tổng ba cạnh: 6 + 8 + 11 = 25 cm."],
        ["Một hình chữ nhật có chiều dài 12 cm, chiều rộng 5 cm. Diện tích là bao nhiêu?", "60 cm²", ["34 cm²", "17 cm²", "120 cm²"], "Diện tích hình chữ nhật", "Diện tích hình chữ nhật bằng chiều dài nhân chiều rộng: 12 × 5 = 60 cm²."],
        ["Một hình vuông có chu vi 32 cm. Diện tích của hình vuông là bao nhiêu?", "64 cm²", ["32 cm²", "128 cm²", "16 cm²"], "Diện tích hình vuông", "Cạnh hình vuông là 32 : 4 = 8 cm; diện tích là 8 × 8 = 64 cm²."],
        ["Một góc có số đo 127°. Góc đó thuộc loại nào?", "Góc tù", ["Góc nhọn", "Góc vuông", "Góc bẹt"], "Nhận biết góc", "Góc tù có số đo lớn hơn 90° và nhỏ hơn 180°."],
        ["Một hình bình hành có đáy 14 cm và chiều cao tương ứng 6 cm. Diện tích là bao nhiêu?", "84 cm²", ["40 cm²", "168 cm²", "20 cm²"], "Diện tích hình bình hành", "Diện tích hình bình hành bằng đáy nhân chiều cao: 14 × 6 = 84 cm²."],
        ["Một hình thoi có hai đường chéo dài 10 cm và 8 cm. Diện tích là bao nhiêu?", "40 cm²", ["80 cm²", "18 cm²", "36 cm²"], "Diện tích hình thoi", "Diện tích bằng nửa tích hai đường chéo: (10 × 8) : 2 = 40 cm²."],
        ["Một hình thang có hai đáy 7 cm và 13 cm, chiều cao 5 cm. Diện tích là bao nhiêu?", "50 cm²", ["100 cm²", "25 cm²", "65 cm²"], "Diện tích hình thang", "Diện tích bằng tổng hai đáy nhân chiều cao rồi chia 2: (7 + 13) × 5 : 2 = 50 cm²."],
        ["Một lục giác đều có cạnh 4 cm. Chu vi của hình là bao nhiêu?", "24 cm", ["16 cm", "20 cm", "12 cm"], "Chu vi đa giác đều", "Lục giác đều có 6 cạnh bằng nhau nên chu vi là 6 × 4 = 24 cm."],
        ["Một nền nhà hình chữ nhật rộng 4 m, dài 7 m được lát bằng gạch vuông cạnh 1 m. Cần bao nhiêu viên gạch để phủ kín nền?", "28 viên", ["11 viên", "22 viên", "56 viên"], "Diện tích trong thực tiễn", "Diện tích nền là 4 × 7 = 28 m²; mỗi viên phủ 1 m² nên cần 28 viên."]
      ],
      "7": [
        ["Hai góc trong một tam giác lần lượt là 48° và 67°. Góc còn lại bằng bao nhiêu?", "65°", ["55°", "75°", "115°"], "Tổng góc tam giác", "Tổng ba góc là 180° nên góc còn lại bằng 180° − 48° − 67° = 65°."],
        ["Tam giác cân có góc ở đỉnh bằng 40°. Mỗi góc ở đáy bằng bao nhiêu?", "70°", ["80°", "60°", "140°"], "Tam giác cân", "Hai góc ở đáy bằng nhau và có tổng 180° − 40° = 140°, nên mỗi góc bằng 70°."],
        ["Hai góc đối đỉnh, một góc bằng 73°. Góc còn lại bằng bao nhiêu?", "73°", ["107°", "17°", "146°"], "Góc đối đỉnh", "Hai góc đối đỉnh luôn bằng nhau."],
        ["Hai cạnh của một tam giác dài 5 cm và 9 cm. Độ dài nguyên nào sau đây có thể là cạnh thứ ba?", "7 cm", ["4 cm", "14 cm", "3 cm"], "Bất đẳng thức tam giác", "Cạnh thứ ba x phải thỏa 9 − 5 < x < 9 + 5; trong các lựa chọn chỉ 7 thỏa mãn."],
        ["Trọng tâm chia mỗi đường trung tuyến thành hai đoạn theo tỉ số tính từ đỉnh là bao nhiêu?", "2 : 1", ["1 : 1", "1 : 2", "3 : 1"], "Trọng tâm tam giác", "Trọng tâm nằm trên trung tuyến và chia trung tuyến theo tỉ số 2 : 1 tính từ đỉnh."],
        ["Một điểm nằm trên đường trung trực của đoạn AB. Khoảng cách từ điểm đó đến A là 6 cm. Khoảng cách đến B bằng bao nhiêu?", "6 cm", ["3 cm", "12 cm", "Không xác định"], "Đường trung trực", "Mọi điểm trên đường trung trực của AB cách đều hai đầu mút A và B."],
        ["Tam giác ABC có AB = AC và góc B bằng 54°. Góc C bằng bao nhiêu?", "54°", ["72°", "126°", "36°"], "Tam giác cân", "Hai cạnh AB và AC bằng nhau nên hai góc đối diện là góc B và C bằng nhau."],
        ["Một tam giác có hai cạnh 7 cm và 10 cm. Độ dài nào sau đây không thể là cạnh thứ ba?", "18 cm", ["3 cm", "17 cm", "20 cm"], "Bất đẳng thức tam giác", "Cạnh thứ ba x phải thỏa 10 − 7 < x < 10 + 7, tức 3 < x < 17 cm."],
        ["Hai tam giác có hai cạnh tương ứng bằng nhau và góc xen giữa bằng nhau. Trường hợp bằng nhau nào được áp dụng?", "Cạnh – góc – cạnh", ["Cạnh – cạnh – cạnh", "Góc – cạnh – góc", "Chỉ có một góc bằng nhau"], "Tam giác bằng nhau", "Hai cạnh và góc xen giữa tương ứng bằng nhau là trường hợp cạnh – góc – cạnh."],
        ["Một góc ngoài của tam giác bằng 124°. Một góc trong không kề với góc ngoài đó bằng 53°. Góc trong còn lại bằng bao nhiêu?", "71°", ["53°", "109°", "124°"], "Góc ngoài tam giác", "Góc ngoài bằng tổng hai góc trong không kề; góc còn lại là 124° − 53° = 71°."]
      ],
      "8": [
        ["Tứ giác có ba góc lần lượt là 82°, 91° và 103°. Góc thứ tư bằng bao nhiêu?", "84°", ["96°", "74°", "104°"], "Tổng góc tứ giác", "Tổng góc trong tứ giác là 360°; góc còn lại là 360° − 82° − 91° − 103° = 84°."],
        ["Hình bình hành có một góc bằng 68°. Góc kề với nó bằng bao nhiêu?", "112°", ["68°", "22°", "292°"], "Hình bình hành", "Hai góc kề của hình bình hành bù nhau nên góc kề bằng 180° − 68° = 112°."],
        ["Hình thoi có hai đường chéo dài 12 cm và 16 cm. Diện tích hình thoi bằng bao nhiêu?", "96 cm²", ["192 cm²", "56 cm²", "48 cm²"], "Diện tích hình thoi", "Diện tích bằng nửa tích hai đường chéo: 12 × 16 : 2 = 96 cm²."],
        ["Một tam giác vuông có hai cạnh góc vuông 9 cm và 12 cm. Cạnh huyền dài bao nhiêu?", "15 cm", ["21 cm", "14 cm", "18 cm"], "Định lý Pythagore", "Theo định lý Pythagore, cạnh huyền bằng √(9² + 12²) = 15 cm."],
        ["Trong tam giác ABC, DE song song BC, AD = 4 cm, DB = 6 cm và AE = 5 cm. Độ dài EC bằng bao nhiêu?", "7,5 cm", ["3 cm", "6 cm", "12 cm"], "Định lý Thales", "Theo định lý Thales, AD/DB = AE/EC; do đó 4/6 = 5/EC và EC = 7,5 cm."],
        ["Hai tam giác đồng dạng có tỉ số độ dài tương ứng là 3 : 5. Tỉ số diện tích của chúng là bao nhiêu?", "9 : 25", ["3 : 5", "6 : 10", "9 : 15"], "Tam giác đồng dạng", "Tỉ số diện tích bằng bình phương tỉ số đồng dạng: 3² : 5² = 9 : 25."],
        ["Một lăng trụ đứng có diện tích đáy 18 cm² và chiều cao 7 cm. Thể tích bằng bao nhiêu?", "126 cm³", ["25 cm³", "63 cm³", "252 cm³"], "Thể tích lăng trụ", "Thể tích lăng trụ bằng diện tích đáy nhân chiều cao: 18 × 7 = 126 cm³."],
        ["Hình chóp có diện tích đáy 30 cm² và chiều cao 9 cm. Thể tích bằng bao nhiêu?", "90 cm³", ["270 cm³", "120 cm³", "39 cm³"], "Thể tích hình chóp", "Thể tích hình chóp bằng một phần ba diện tích đáy nhân chiều cao: 30 × 9 : 3 = 90 cm³."],
        ["Một hình chữ nhật có hai cạnh 8 cm và 15 cm. Đường chéo dài bao nhiêu?", "17 cm", ["23 cm", "16 cm", "13 cm"], "Đường chéo hình chữ nhật", "Đường chéo là cạnh huyền của tam giác vuông: √(8² + 15²) = 17 cm."],
        ["Tam giác có đáy 14 cm và đường cao tương ứng 9 cm. Diện tích bằng bao nhiêu?", "63 cm²", ["126 cm²", "46 cm²", "23 cm²"], "Diện tích tam giác", "Diện tích tam giác bằng đáy nhân chiều cao rồi chia 2: 14 × 9 : 2 = 63 cm²."]
      ],
      "9": [
        ["Tam giác vuông có cạnh huyền 13 cm và một cạnh góc vuông 5 cm. Cạnh góc vuông còn lại bằng bao nhiêu?", "12 cm", ["8 cm", "18 cm", "10 cm"], "Định lý Pythagore", "Cạnh còn lại bằng √(13² − 5²) = √144 = 12 cm."],
        ["Trong tam giác vuông, góc nhọn α có cạnh đối 6 cm và cạnh huyền 10 cm. sin α bằng bao nhiêu?", "0,6", ["0,4", "1,67", "0,8"], "Tỉ số lượng giác", "sin α = cạnh đối : cạnh huyền = 6 : 10 = 0,6."],
        ["Đường tròn có bán kính 7 cm. Chu vi đường tròn là bao nhiêu?", "14π cm", ["49π cm", "7π cm", "28π cm"], "Chu vi đường tròn", "Chu vi đường tròn bằng 2πr = 2π × 7 = 14π cm."],
        ["Góc ở tâm chắn một cung có số đo 100°. Góc nội tiếp cùng chắn cung đó bằng bao nhiêu?", "50°", ["100°", "200°", "40°"], "Góc nội tiếp", "Góc nội tiếp cùng chắn một cung bằng nửa góc ở tâm."],
        ["Tiếp tuyến tại điểm A của đường tròn tâm O vuông góc với đoạn thẳng nào?", "OA", ["Một dây bất kỳ", "Đường kính song song OA", "Không có quan hệ vuông góc"], "Tiếp tuyến đường tròn", "Tiếp tuyến tại A vuông góc với bán kính OA."],
        ["Một hình trụ có bán kính đáy 3 cm và chiều cao 8 cm. Thể tích bằng bao nhiêu?", "72π cm³", ["24π cm³", "48π cm³", "144π cm³"], "Thể tích hình trụ", "Thể tích hình trụ V = πr²h = π × 3² × 8 = 72π cm³."],
        ["Hình nón có bán kính đáy 4 cm và chiều cao 9 cm. Thể tích bằng bao nhiêu?", "48π cm³", ["144π cm³", "36π cm³", "12π cm³"], "Thể tích hình nón", "V = πr²h : 3 = π × 4² × 9 : 3 = 48π cm³."],
        ["Hai tiếp tuyến kẻ từ điểm P ngoài đường tròn tiếp xúc tại A và B. Nếu PA = 8 cm thì PB bằng bao nhiêu?", "8 cm", ["4 cm", "16 cm", "Không đủ dữ kiện"], "Hai tiếp tuyến cắt nhau", "Hai tiếp tuyến kẻ từ cùng một điểm ngoài đường tròn có độ dài bằng nhau."],
        ["Hình cầu có bán kính 3 cm. Diện tích mặt cầu bằng bao nhiêu?", "36π cm²", ["12π cm²", "27π cm²", "108π cm²"], "Diện tích mặt cầu", "Diện tích mặt cầu S = 4πr² = 4π × 9 = 36π cm²."],
        ["Tứ giác nội tiếp có một góc bằng 108°. Góc đối diện bằng bao nhiêu?", "72°", ["108°", "252°", "18°"], "Tứ giác nội tiếp", "Hai góc đối của tứ giác nội tiếp bù nhau nên góc đối diện bằng 180° − 108° = 72°."]
      ]
    };
    const rows = questionsByGrade[khoi];
    if (!rows) throw new Error(`Không có bộ câu hỏi hình học cho khối ${khoi}.`);
    return rows.map(([question, answer, wrong, topic, explanation]) =>
      taoCauTracNghiem(question, answer, wrong, topic, explanation, { challenge: true })
    );
  }
  
  function moRongHSGToan(khoi) {
    const questionsByGrade = {
      "6": [
        {
          topic: "Số học và chia dư",
          question: "Một số tự nhiên khi chia cho 5 dư 2, chia cho 7 dư 4.",
          parts: [
            { label: "a", prompt: "Tìm số tự nhiên dương nhỏ nhất thỏa mãn.", answer: "32", explanation: "Các số dư 2 khi chia cho 5 là 2, 7, 12, 17, 22, 27, 32; trong đó 32 chia 7 dư 4." },
            { label: "b", prompt: "Có bao nhiêu số dương không vượt quá 1000 thỏa mãn điều kiện trên?", answer: "28", explanation: "Các nghiệm là 32+35k với k=0,1,...,27; vậy có 28 nghiệm không vượt quá 1000." }
          ]
        },
        {
          topic: "Phân số",
          question: "Cho hai phân số 3/4 và 1/6.",
          parts: [
            { label: "a", prompt: "Tính hiệu 3/4 − 1/6.", answer: "7/12", explanation: "Quy đồng: 3/4−1/6=9/12−2/12=7/12." },
            { label: "b", prompt: "Tính thương của hiệu vừa tìm được và 7/8.", answer: "2/3", explanation: "(7/12):(7/8)=7/12×8/7=2/3." }
          ]
        },
        {
          topic: "Hình học",
          question: "Một mảnh vườn hình chữ nhật có chu vi 70 m. Chiều dài hơn chiều rộng 9 m.",
          parts: [
            { label: "a", prompt: "Tính chiều dài và chiều rộng (ghi theo thứ tự: dài; rộng).", answer: "22;13", explanation: "Nửa chu vi là 35 m. Chiều dài=(35+9):2=22 m; chiều rộng=(35−9):2=13 m." },
            { label: "b", prompt: "Tính diện tích mảnh vườn.", answer: "286", explanation: "Diện tích bằng 22×13=286 m²." }
          ]
        },
        {
          topic: "Bội chung và đếm",
          question: "Xét các số tự nhiên từ 1 đến 100.",
          parts: [
            { label: "a", prompt: "Có bao nhiêu số chia hết cho 3?", answer: "33", explanation: "Có ⌊100:3⌋=33 số." },
            { label: "b", prompt: "Có bao nhiêu số chia hết cho 3 hoặc 5?", answer: "47", explanation: "Theo nguyên tắc cộng trừ: 33+20−6=47; có 6 số chia hết cho cả 3 và 5." }
          ]
        },
        {
          topic: "Tỉ số và suy luận",
          question: "Ban đầu số học sinh nam bằng 3/5 số học sinh nữ. Khi có thêm 4 học sinh nam và 2 học sinh nữ rời nhóm, số nam và nữ bằng nhau.",
          parts: [
            { label: "a", prompt: "Số nam và nữ ban đầu ứng với tỉ lệ bao nhiêu phần?", answer: "3;5", explanation: "Tỉ lệ nam:nữ là 3:5." },
            { label: "b", prompt: "Tìm số học sinh nam và nữ ban đầu (ghi theo thứ tự: nam; nữ).", answer: "9;15", explanation: "Gọi số nam, nữ lần lượt là 3k và 5k. Điều kiện 3k+4=5k−2 suy ra k=3; vậy có 9 nam và 15 nữ." }
          ]
        },
        {
          topic: "Chữ số và tính chia hết",
          question: "Xét các số có dạng 5a3b, trong đó a và b là chữ số.",
          parts: [
            { label: "a", prompt: "Có bao nhiêu số dạng trên chia hết cho cả 3 và 5?", answer: "6", explanation: "b bằng 0 hoặc 5. Dùng dấu hiệu chia hết cho 3 cho ba giá trị a ứng với mỗi trường hợp, có tất cả 6 số." },
            { label: "b", prompt: "Tìm số lớn nhất dạng trên chia hết cho cả 3 và 5.", answer: "5835", explanation: "Với b=5, tổng chữ số 13+a chia hết cho 3 khi a=2,5,8; số lớn nhất là 5835." }
          ]
        },
        {
          topic: "Dãy số và quy luật",
          question: "Tính tổng các số lẻ liên tiếp bắt đầu từ 1.",
          parts: [
            { label: "a", prompt: "Có bao nhiêu số hạng để tổng bằng 225?", answer: "15", explanation: "Tổng n số lẻ đầu tiên bằng n². Vì n²=225 nên n=15." },
            { label: "b", prompt: "Số hạng cuối cùng trong tổng đó là bao nhiêu?", answer: "29", explanation: "Số lẻ thứ 15 là 2×15−1=29." }
          ]
        },
        {
          topic: "Số học và chia dư",
          question: "Một số tự nhiên khi chia cho 4 dư 1, chia cho 6 dư 3 và chia hết cho 5.",
          parts: [
            { label: "a", prompt: "Tìm số dương nhỏ nhất thỏa mãn.", answer: "45", explanation: "Các số chia hết cho 5 và dư 1 khi chia 4 có dạng 5, 25, 45,...; 45 chia 6 dư 3." },
            { label: "b", prompt: "Có bao nhiêu số dương không vượt quá 1000 thỏa mãn?", answer: "16", explanation: "Các nghiệm là 45+60k. Với 45+60k≤1000 thì k=0,...,15, có 16 nghiệm." }
          ]
        },
        {
          topic: "Bài toán chữ số",
          question: "Một số có hai chữ số. Tổng hai chữ số bằng 9; đổi vị trí hai chữ số thì số mới nhỏ hơn số ban đầu 27 đơn vị.",
          parts: [
            { label: "a", prompt: "Chữ số hàng chục lớn hơn chữ số hàng đơn vị bao nhiêu?", answer: "3", explanation: "Hiệu hai số khi đổi chỗ là 9 lần hiệu hai chữ số; 27:9=3." },
            { label: "b", prompt: "Tìm số ban đầu.", answer: "63", explanation: "Hai chữ số có tổng 9, hiệu 3 nên lần lượt là 6 và 3; số ban đầu là 63." }
          ]
        },
        {
          topic: "Hình học cực trị",
          question: "Một hình chữ nhật có chu vi 40 cm và các cạnh có độ dài nguyên dương.",
          parts: [
            { label: "a", prompt: "Tìm diện tích lớn nhất có thể có.", answer: "100", explanation: "Hai cạnh có tổng 20. Với tổng cố định, tích lớn nhất khi hai số bằng nhau: 10×10=100." },
            { label: "b", prompt: "Tìm hai cạnh để đạt diện tích lớn nhất.", answer: "10;10", explanation: "Hình chữ nhật đạt diện tích lớn nhất là hình vuông cạnh 10 cm." }
          ]
        },
        {
          topic: "Số học và đồng dư",
          question: "Một số có ba chữ số khi chia cho 9 dư 2 và chia cho 5 dư 3.",
          parts: [
            { label: "a", prompt: "Tìm số nhỏ nhất có ba chữ số thỏa mãn.", answer: "128", explanation: "Các số dư 2 khi chia 9 có dạng 9k+2. Điều kiện chia 5 dư 3 cho k≡4 (mod 5), nên số có dạng 38+45t; số nhỏ nhất có ba chữ số là 128." },
            { label: "b", prompt: "Tìm số lớn nhất có ba chữ số thỏa mãn.", answer: "983", explanation: "Các nghiệm là 128+45t. Với t=19 được 983; t=20 được 1028 nên vượt quá ba chữ số." }
          ]
        },
        {
          topic: "Dãy số và suy luận",
          question: "Tổng của ba số chẵn liên tiếp bằng 156.",
          parts: [
            { label: "a", prompt: "Tìm số chẵn ở giữa.", answer: "52", explanation: "Ba số chẵn liên tiếp đối xứng quanh số ở giữa, nên số ở giữa bằng 156:3=52." },
            { label: "b", prompt: "Tính tích của số nhỏ nhất và số lớn nhất.", answer: "2700", explanation: "Ba số là 50, 52, 54; tích hai số ngoài là 50×54=2700." }
          ]
        }
      ],
      "7": [
        {
          topic: "Tỉ lệ thức",
          question: "Ba lớp 7A, 7B, 7C quyên góp sách theo tỉ lệ 2:3:5. Tổng số sách là 120 quyển.",
          parts: [
            { label: "a", prompt: "Tính số sách mỗi lớp quyên góp (ghi theo thứ tự 7A; 7B; 7C).", answer: "24;36;60", explanation: "Tổng số phần là 10, mỗi phần ứng với 12 quyển." },
            { label: "b", prompt: "Nếu 7A chuyển 6 quyển cho 7B, tỉ số số sách của 7A và 7B lúc này là bao nhiêu?", answer: "3/7", explanation: "Sau khi chuyển, 7A có 18 quyển và 7B có 42 quyển; tỉ số là 18/42=3/7." }
          ]
        },
        {
          topic: "Góc và tam giác",
          question: "Ba góc trong của một tam giác tỉ lệ với 2:3:4.",
          parts: [
            { label: "a", prompt: "Tính ba góc theo thứ tự tỉ lệ đã cho (đơn vị độ).", answer: "40;60;80", explanation: "Mỗi phần là 180°:(2+3+4)=20°; ba góc là 40°, 60°, 80°." },
            { label: "b", prompt: "Tính góc ngoài tại đỉnh có góc trong lớn nhất.", answer: "100", explanation: "Góc ngoài kề bù với góc 80°, nên bằng 180°−80°=100°." }
          ]
        },
        {
          topic: "Số hữu tỉ",
          question: "Cho biểu thức A = (−3/4 + 5/6) : (−1/3).",
          parts: [
            { label: "a", prompt: "Tính giá trị trong ngoặc.", answer: "1/12", explanation: "−3/4+5/6=−9/12+10/12=1/12." },
            { label: "b", prompt: "Tính A.", answer: "−1/4", explanation: "A=(1/12):(−1/3)=1/12×(−3)=−1/4." }
          ]
        },
        {
          topic: "Đại lượng tỉ lệ",
          question: "Một công việc được 8 máy giống nhau hoàn thành trong 15 giờ. Các máy làm với cùng năng suất.",
          parts: [
            { label: "a", prompt: "Tính tổng số máy-giờ cần để hoàn thành công việc.", answer: "120", explanation: "Khối lượng công việc là 8×15=120 máy-giờ." },
            { label: "b", prompt: "Nếu dùng 12 máy với năng suất không đổi, cần bao nhiêu giờ?", answer: "10", explanation: "Thời gian là 120:12=10 giờ." }
          ]
        },
        {
          topic: "Bội chung nhỏ nhất",
          question: "Ba đèn báo cùng sáng lúc 7 giờ. Sau đó chúng lần lượt chớp sáng sau mỗi 12 phút, 18 phút và 30 phút.",
          parts: [
            { label: "a", prompt: "Sau ít nhất bao nhiêu phút cả ba đèn lại cùng sáng?", answer: "180", explanation: "BCNN(12,18,30)=180 phút." },
            { label: "b", prompt: "Trong 24 giờ tiếp theo, kể từ sau 7 giờ, có bao nhiêu lần cả ba đèn cùng sáng?", answer: "8", explanation: "Chúng cùng sáng mỗi 180 phút. Trong 1440 phút có 8 chu kì, nên có 8 lần sau thời điểm ban đầu." }
          ]
        },
        {
          topic: "Ước chung và bội chung",
          question: "Hai số tự nhiên có ƯCLN bằng 6 và BCNN bằng 180.",
          parts: [
            { label: "a", prompt: "Tìm tổng nhỏ nhất có thể của hai số.", answer: "66", explanation: "Viết hai số là 6a và 6b với (a,b)=1, ab=30. Các cặp nguyên tố cùng nhau là (1,30),(2,15),(3,10),(5,6); tổng nhỏ nhất là 6(5+6)=66." },
            { label: "b", prompt: "Tìm hai số ứng với tổng nhỏ nhất (ghi theo thứ tự tăng dần).", answer: "30;36", explanation: "Cặp đạt tổng nhỏ nhất là (a,b)=(5,6), nên hai số là 30 và 36." }
          ]
        },
        {
          topic: "Tam giác vuông và diện tích",
          question: "Ba cạnh của một tam giác vuông tỉ lệ với 3:4:5. Chu vi tam giác bằng 72 cm.",
          parts: [
            { label: "a", prompt: "Tính độ dài ba cạnh theo thứ tự tăng dần.", answer: "18;24;30", explanation: "Tổng tỉ số là 12, mỗi phần bằng 72:12=6 cm." },
            { label: "b", prompt: "Tính diện tích tam giác.", answer: "216", explanation: "Hai cạnh góc vuông là 18 cm và 24 cm; diện tích bằng 18×24:2=216 cm²." }
          ]
        },
        {
          topic: "Số nguyên và bất đẳng thức",
          question: "Cho số nguyên n thỏa mãn −4<n<5.",
          parts: [
            { label: "a", prompt: "Tìm giá trị nhỏ nhất của n²−2n.", answer: "-1", explanation: "n²−2n=(n−1)²−1 đạt giá trị nhỏ nhất −1 khi n=1." },
            { label: "b", prompt: "Có bao nhiêu số nguyên n để n²−2n≤0?", answer: "3", explanation: "n(n−2)≤0 nên n=0,1,2; cả ba số đều thuộc khoảng đã cho." }
          ]
        },
        {
          topic: "Bài toán tỉ lệ",
          question: "Một đội dự định làm xong công việc trong 12 ngày với 15 người. Sau 4 ngày làm, đội được bổ sung thêm 5 người có cùng năng suất.",
          parts: [
            { label: "a", prompt: "Tính phần công việc còn lại sau 4 ngày (lấy toàn bộ công việc bằng 1).", answer: "2/3", explanation: "Sau 4 ngày hoàn thành 4/12=1/3 công việc, còn lại 2/3." },
            { label: "b", prompt: "Nếu cả 20 người cùng làm từ sau ngày thứ tư, họ cần thêm bao nhiêu ngày để hoàn thành?", answer: "6", explanation: "15 người cần 8 ngày công để làm phần còn lại. Với 20 người, thời gian là 15×8:20=6 ngày." }
          ]
        },
        {
          topic: "Biểu thức số hữu tỉ",
          question: "Cho A=(2/3−1/4):(5/6−1/3).",
          parts: [
            { label: "a", prompt: "Tính tử số của phép chia sau khi thực hiện hai phép trừ.", answer: "5/12", explanation: "2/3−1/4=8/12−3/12=5/12." },
            { label: "b", prompt: "Tính A.", answer: "5/6", explanation: "5/6−1/3=1/2, nên A=(5/12):(1/2)=5/6." }
          ]
        },
        {
          topic: "Tính chia hết",
          question: "Cho n là một số nguyên lẻ.",
          parts: [
            { label: "a", prompt: "Tính 101²−1.", answer: "10200", explanation: "101²−1=10201−1=10200." },
            { label: "b", prompt: "Tính thương (101²−1):8.", answer: "1275", explanation: "Vì 101²−1=10200 nên thương khi chia cho 8 là 1275; tổng quát, với n lẻ thì n²−1=(n−1)(n+1) chia hết cho 8." }
          ]
        },
        {
          topic: "Tỉ lệ và phần trăm",
          question: "Một món hàng được giảm giá 20%, sau đó giá mới lại tăng 20%. Giá ban đầu là 500 nghìn đồng.",
          parts: [
            { label: "a", prompt: "Tính giá sau khi giảm.", answer: "400", explanation: "500×(1−20%)=400 nghìn đồng." },
            { label: "b", prompt: "Giá cuối cùng bằng bao nhiêu phần trăm giá ban đầu?", answer: "96", explanation: "Giá cuối là 400×1,2=480 nghìn đồng, bằng 96% giá ban đầu." }
          ]
        }
      ],
      "8": [
        {
          topic: "Phương trình và bài toán",
          question: "Một cửa hàng bán vở và bút. Ba quyển vở cùng hai chiếc bút giá 54 nghìn đồng; hai quyển vở cùng ba chiếc bút giá 51 nghìn đồng.",
          parts: [
            { label: "a", prompt: "Gọi giá một quyển vở là x, một chiếc bút là y. Lập hệ phương trình.", answer: "3x+2y=54;2x+3y=51", explanation: "Từ hai lần mua lần lượt lập được 3x+2y=54 và 2x+3y=51." },
            { label: "b", prompt: "Tìm giá một quyển vở và một chiếc bút (nghìn đồng, theo thứ tự vở; bút).", answer: "12;9", explanation: "Giải hệ được x=12, y=9." }
          ]
        },
        {
          topic: "Phân tích đa thức",
          question: "Cho biểu thức P = x² − 9x + 20.",
          parts: [
            { label: "a", prompt: "Phân tích P thành nhân tử.", answer: "(x−4)(x−5)", explanation: "Tìm hai số có tổng 9, tích 20 là 4 và 5." },
            { label: "b", prompt: "Tìm mọi số nguyên x để P là một số nguyên tố.", answer: "3;6", explanation: "P=(x−4)(x−5). Với x nguyên, hai thừa số là hai số nguyên liên tiếp; tích là số nguyên tố khi một thừa số bằng 1 và thừa số kia là số nguyên tố, hoặc khi cả hai thừa số âm và một thừa số bằng −1. Suy ra x=6 hoặc x=3." }
          ]
        },
        {
          topic: "Định lý Pythagore",
          question: "Một hình chữ nhật có đường chéo 25 cm, chiều rộng 15 cm.",
          parts: [
            { label: "a", prompt: "Tính chiều dài hình chữ nhật.", answer: "20", explanation: "Theo Pythagore, chiều dài là √(25²−15²)=20 cm." },
            { label: "b", prompt: "Tính chu vi hình chữ nhật.", answer: "70", explanation: "Chu vi bằng 2×(20+15)=70 cm." }
          ]
        },
        {
          topic: "Phương trình phân thức",
          question: "Giải phương trình (x−1)/(x+1) + (x+1)/(x−1) = 10/3.",
          parts: [
            { label: "a", prompt: "Nêu điều kiện xác định của phương trình.", answer: "x!=1;x!=-1", explanation: "Các mẫu x+1 và x−1 phải khác 0, do đó x khác −1 và 1." },
            { label: "b", prompt: "Rút gọn vế trái rồi tìm các nghiệm.", answer: "-2;2", explanation: "Vế trái bằng 2(x²+1)/(x²−1). Phương trình tương đương 6(x²+1)=10(x²−1), suy ra x²=4. Cả −2 và 2 đều thỏa điều kiện." }
          ]
        },
        {
          topic: "Hằng đẳng thức",
          question: "Cho a+b=11 và ab=24.",
          parts: [
            { label: "a", prompt: "Tính a²+b².", answer: "73", explanation: "a²+b²=(a+b)²−2ab=121−48=73." },
            { label: "b", prompt: "Tính a³+b³.", answer: "539", explanation: "a³+b³=(a+b)³−3ab(a+b)=1331−792=539." }
          ]
        },
        {
          topic: "Phương trình nghiệm nguyên",
          question: "Tìm các cặp số nguyên dương (x,y) thỏa mãn x+y=12.",
          parts: [
            { label: "a", prompt: "Giá trị lớn nhất của tích xy là bao nhiêu?", answer: "36", explanation: "Với tổng x+y=12 cố định, xy lớn nhất khi x=y=6; tích lớn nhất là 36." },
            { label: "b", prompt: "Có bao nhiêu cặp có thứ tự (x,y) để xy=35?", answer: "2", explanation: "Các cặp là (5,7) và (7,5), có 2 cặp có thứ tự." }
          ]
        },
        {
          topic: "Hình học và diện tích",
          question: "Tam giác ABC có đáy BC=16 cm và diện tích 96 cm². Điểm M là trung điểm của BC.",
          parts: [
            { label: "a", prompt: "Tính độ dài đường cao kẻ từ A xuống BC.", answer: "12", explanation: "96=16×h:2 nên h=12 cm." },
            { label: "b", prompt: "Tính diện tích tam giác ABM.", answer: "48", explanation: "M là trung điểm BC nên BM=BC/2; hai tam giác ABM và AMC có cùng chiều cao, do đó diện tích mỗi tam giác bằng 96:2=48 cm²." }
          ]
        },
        {
          topic: "Phân thức đại số",
          question: "Cho x là số hữu tỉ khác 0 và A=(x²−9)/x.",
          parts: [
            { label: "a", prompt: "Tính A khi x=3/2.", answer: "-9/2", explanation: "A=((3/2)²−9):(3/2)=(9/4−36/4)×2/3=−9/2." },
            { label: "b", prompt: "Tìm x để A=0.", answer: "-3;3", explanation: "A=0 khi x²−9=0, suy ra x=−3 hoặc x=3; cả hai đều khác 0." }
          ]
        },
        {
          topic: "Chứng minh chia hết",
          question: "Cho n là số nguyên. Xét tích n(n+1)(n+2).",
          parts: [
            { label: "a", prompt: "Trong ba số liên tiếp luôn có ít nhất một số chia hết cho số nào?", answer: "3", explanation: "Trong ba số nguyên liên tiếp, một số chia hết cho 3." },
            { label: "b", prompt: "Tính phần dư của n(n+1)(n+2) khi chia cho 6.", answer: "0", explanation: "Ngoài một thừa số chia hết cho 3, trong ba số liên tiếp còn có ít nhất một số chẵn; tích chia hết cho 6." }
          ]
        },
        {
          topic: "Phương trình và số nguyên",
          question: "Tìm số nguyên dương n sao cho n²−5n+6 là số nguyên tố.",
          parts: [
            { label: "a", prompt: "Phân tích n²−5n+6 thành nhân tử.", answer: "(n-2)(n-3)", explanation: "n²−5n+6=(n−2)(n−3)." },
            { label: "b", prompt: "Tìm tất cả n nguyên dương thỏa mãn.", answer: "1;4", explanation: "Hai thừa số là hai số nguyên liên tiếp. Tích là số nguyên tố khi n=1 cho tích 2 hoặc n=4 cho tích 2." }
          ]
        },
        {
          topic: "Hình học và bất đẳng thức",
          question: "Một hình chữ nhật có chu vi 36 cm. Hai cạnh là các số nguyên dương.",
          parts: [
            { label: "a", prompt: "Tìm diện tích lớn nhất có thể có.", answer: "81", explanation: "Tổng hai cạnh bằng 18. Tích lớn nhất đạt khi hai cạnh cùng bằng 9, do đó diện tích lớn nhất là 81 cm²." },
            { label: "b", prompt: "Có bao nhiêu cặp cạnh nguyên dương không kể thứ tự để diện tích bằng 77 cm²?", answer: "1", explanation: "Cần hai số có tổng 18 và tích 77; nghiệm của t²−18t+77=0 là 7 và 11, nên có đúng một cặp." }
          ]
        },
        {
          topic: "Cực trị biểu thức",
          question: "Cho x là số nguyên thỏa mãn 0≤x≤10 và A=(x−4)(10−x).",
          parts: [
            { label: "a", prompt: "Tìm giá trị lớn nhất của A.", answer: "9", explanation: "A=−x²+14x−40=−(x−7)²+9, nên giá trị lớn nhất là 9 khi x=7." },
            { label: "b", prompt: "Có bao nhiêu giá trị x để A=0?", answer: "2", explanation: "A=0 khi x−4=0 hoặc 10−x=0, tức x=4 hoặc x=10; có 2 giá trị." }
          ]
        }
      ],
      "9": [
        {
          topic: "Hệ thức Viète",
          question: "Phương trình x² − 7x + 10 = 0 có hai nghiệm x₁, x₂.",
          parts: [
            { label: "a", prompt: "Tính x₁+x₂ và x₁x₂ (theo thứ tự: tổng; tích).", answer: "7;10", explanation: "Theo Viète, tổng hai nghiệm bằng 7, tích bằng 10." },
            { label: "b", prompt: "Tính x₁²+x₂².", answer: "29", explanation: "x₁²+x₂²=(x₁+x₂)²−2x₁x₂=49−20=29." },
            { label: "c", prompt: "Tính x₁³+x₂³.", answer: "133", explanation: "x₁³+x₂³=(x₁+x₂)³−3x₁x₂(x₁+x₂)=343−210=133." }
          ]
        },
        {
          topic: "Hàm số và parabol",
          question: "Cho đường thẳng y=x+2 và parabol y=x².",
          parts: [
            { label: "a", prompt: "Tìm hoành độ các giao điểm (ghi theo thứ tự tăng dần).", answer: "-1;2", explanation: "Giải x²=x+2: (x−2)(x+1)=0, nên x=−1 hoặc x=2." },
            { label: "b", prompt: "Tính tung độ của giao điểm có hoành độ dương.", answer: "4", explanation: "Với x=2, y=2+2=4." }
          ]
        },
        {
          topic: "Hệ phương trình",
          question: "Hai số có tổng bằng 17. Số thứ nhất nhỏ hơn 6. Nếu tăng số thứ nhất thêm 3 và giảm số thứ hai đi 2 thì tích hai số mới bằng 80.",
          parts: [
            { label: "a", prompt: "Gọi số thứ nhất là x, biểu diễn số thứ hai theo x.", answer: "17-x", explanation: "Tổng hai số bằng 17 nên số thứ hai là 17−x." },
            { label: "b", prompt: "Tìm hai số ban đầu (theo thứ tự tăng dần).", answer: "5;12", explanation: "(x+3)(15−x)=80 suy ra x²−12x+35=0, nên x=5 hoặc 7. Vì số thứ nhất nhỏ hơn 6 nên x=5; số thứ hai là 12." }
          ]
        },
        {
          topic: "Phương trình bậc hai",
          question: "Phương trình x² − (m+1)x + m = 0 có hai nghiệm thực.",
          parts: [
            { label: "a", prompt: "Phân tích vế trái thành nhân tử.", answer: "(x-1)(x-m)", explanation: "x²−(m+1)x+m=(x−1)(x−m)." },
            { label: "b", prompt: "Tìm điều kiện của m để phương trình có hai nghiệm phân biệt đều dương.", answer: "m>0;m!=1", explanation: "Hai nghiệm là 1 và m; để phân biệt và đều dương cần m>0, m khác 1." }
          ]
        },
        {
          topic: "Hình học và hệ thức",
          question: "Tam giác vuông ABC vuông tại A có AB=6 cm, AC=8 cm. Đường cao AH hạ xuống cạnh huyền BC.",
          parts: [
            { label: "a", prompt: "Tính BC.", answer: "10", explanation: "BC=√(6²+8²)=10 cm." },
            { label: "b", prompt: "Tính AH.", answer: "24/5", explanation: "Diện tích tam giác cho AH=AB×AC:BC=48:10=24/5 cm." }
          ]
        },
        {
          topic: "Hệ thức Viète và tham số",
          question: "Phương trình x²−(m+2)x+2m=0 có hai nghiệm x₁,x₂.",
          parts: [
            { label: "a", prompt: "Tính x₁+x₂ và x₁x₂ theo m.", answer: "m+2;2m", explanation: "Theo Viète, tổng hai nghiệm là m+2 và tích là 2m." },
            { label: "b", prompt: "Tìm m để hai nghiệm đều dương.", answer: "m>0", explanation: "Phương trình phân tích thành (x−2)(x−m)=0, hai nghiệm là 2 và m; cả hai dương khi m>0." }
          ]
        },
        {
          topic: "Hàm số bậc nhất",
          question: "Đường thẳng d: y=2x+m đi qua A(1,5).",
          parts: [
            { label: "a", prompt: "Tìm m.", answer: "3", explanation: "Thay A(1,5) vào d: 5=2+m nên m=3." },
            { label: "b", prompt: "Tìm giao điểm của d với trục hoành.", answer: "-3/2;0", explanation: "Cho y=0: 2x+3=0, suy ra giao điểm là (−3/2;0)." }
          ]
        },
        {
          topic: "Bất đẳng thức",
          question: "Cho số thực x.",
          parts: [
            { label: "a", prompt: "Tìm giá trị nhỏ nhất của x²−6x+13.", answer: "4", explanation: "x²−6x+13=(x−3)²+4≥4." },
            { label: "b", prompt: "Giá trị nhỏ nhất đạt được khi x bằng bao nhiêu?", answer: "3", explanation: "Dấu bằng xảy ra khi x−3=0, tức x=3." }
          ]
        },
        {
          topic: "Hình học đường tròn",
          question: "Đường tròn tâm O bán kính 5 cm có dây AB dài 8 cm. OH vuông góc với AB tại H.",
          parts: [
            { label: "a", prompt: "Tính khoảng cách OH.", answer: "3", explanation: "Đường vuông góc từ tâm đến dây chia đôi dây, AH=4. Theo Pythagore, OH=√(5²−4²)=3 cm." },
            { label: "b", prompt: "Tính diện tích tam giác OAB.", answer: "12", explanation: "Diện tích bằng AB×OH:2=8×3:2=12 cm²." }
          ]
        },
        {
          topic: "Hàm số bậc hai và Viète",
          question: "Phương trình x²−(m+3)x+2m+2=0 có hai nghiệm x₁,x₂.",
          parts: [
            { label: "a", prompt: "Tính x₁+x₂ và x₁x₂ theo m.", answer: "m+3;2m+2", explanation: "Theo Viète, tổng hai nghiệm là m+3 và tích là 2m+2." },
            { label: "b", prompt: "Biết một nghiệm bằng 2. Tìm nghiệm còn lại theo m.", answer: "m+1", explanation: "Theo Viète, tổng hai nghiệm là m+3. Nghiệm còn lại bằng m+3−2=m+1." }
          ]
        },
        {
          topic: "Hình học tọa độ",
          question: "Parabol y=x² cắt đường thẳng y=2x+3 tại hai điểm A và B.",
          parts: [
            { label: "a", prompt: "Tìm hoành độ hai giao điểm (theo thứ tự tăng dần).", answer: "-1;3", explanation: "Giải x²=2x+3: (x−3)(x+1)=0 nên x=−1 hoặc x=3." },
            { label: "b", prompt: "Tính độ dài AB.", answer: "4sqrt(5)", explanation: "Hai giao điểm là (−1,1) và (3,9); AB=√((3+1)²+(9−1)²)=√80=4√5." }
          ]
        },
        {
          topic: "Tham số và nghiệm phương trình",
          question: "Phương trình x²−6x+m=0 có hai nghiệm thực.",
          parts: [
            { label: "a", prompt: "Tìm điều kiện của m để phương trình có nghiệm thực.", answer: "m<=9", explanation: "Biệt thức Δ=36−4m≥0 nên m≤9." },
            { label: "b", prompt: "Tìm điều kiện của m để phương trình có hai nghiệm phân biệt đều dương.", answer: "0<m<9", explanation: "Hai nghiệm phân biệt khi m<9. Tổng hai nghiệm bằng 6>0, tích bằng m; để cả hai dương cần m>0. Vậy 0<m<9." }
          ]
        }
      ]
    };
  
    const questions = questionsByGrade[khoi];
    if (!questions) throw new Error(`Không có bộ đề HSG Toán cho lớp ${khoi}.`);
    return questions.map((question) => ({ ...question, loaiCauHoi: "tu-luan-nhieu-y", challenge: true }));
  }
  
  function moRongThuThachToan(khoi) {
    const questions = [];
    const gcd = (first, second) => {
      while (second !== 0) [first, second] = [second, first % second];
      return first;
    };
  
    for (let index = 0; index < 20; index += 1) {
      const variant = Math.floor(index / 4);
      const type = index % 4;
      let question;
      let answer;
      let wrong;
      let topic;
      let explanation;
  
      if (khoi === "6" && type === 0) {
        const middle = 21 + variant * 2;
        const total = middle * 3;
        question = `Tổng của ba số tự nhiên liên tiếp bằng $${total}$. Tìm số ở giữa.`;
        answer = `$${middle}$`;
        wrong = [`$${middle - 1}$`, `$${middle + 1}$`, `$${total / 2}$`];
        topic = "Suy luận số tự nhiên";
        explanation = `Ba số liên tiếp có số ở giữa bằng trung bình cộng: $${total}:3=${middle}$.`;
      } else if (khoi === "6" && type === 1) {
        const first = 6 + variant * 2;
        const second = 8 + variant * 2;
        const divisor = gcd(first, second);
        const lcm = first * second / divisor;
        question = `Hai đèn nháy lần lượt mỗi $${first}$ phút và $${second}$ phút. Nếu cùng nháy lúc 8 giờ, sau ít nhất bao lâu chúng lại cùng nháy?`;
        answer = `$${lcm}$ phút`;
        wrong = [`$${first + second}$ phút`, `$${first * second}$ phút`, `$${divisor}$ phút`];
        topic = "Bội chung nhỏ nhất";
        explanation = `Thời gian cần tìm là $\\operatorname{BCNN}(${first},${second})=${lcm}$ phút.`;
      } else if (khoi === "6" && type === 2) {
        const halfPerimeter = 24 + variant * 2;
        const difference = 4 + variant * 2;
        const length = (halfPerimeter + difference) / 2;
        const width = (halfPerimeter - difference) / 2;
        const area = length * width;
        question = `Hình chữ nhật có chu vi $${halfPerimeter * 2}$ cm, chiều dài hơn chiều rộng $${difference}$ cm. Tính diện tích.`;
        answer = `$${area}\\,\\text{cm}^2$`;
        wrong = [`$${length * length}\\,\\text{cm}^2$`, `$${area + difference}\\,\\text{cm}^2$`, `$${area + halfPerimeter}\\,\\text{cm}^2$`];
        topic = "Bài toán hình học nhiều bước";
        explanation = `Nửa chu vi là $${halfPerimeter}$ cm; hai cạnh lần lượt là $${length}$ cm và $${width}$ cm. Diện tích là $${length}\\times${width}=${area}\\,\\text{cm}^2$.`;
      } else if (khoi === "6") {
        const limit = 90 + variant * 15;
        const count = Math.floor(limit / 3) + Math.floor(limit / 5) - Math.floor(limit / 15);
        question = `Trong các số từ 1 đến $${limit}$, có bao nhiêu số chia hết cho 3 hoặc 5?`;
        answer = `$${count}$`;
        wrong = [`$${Math.floor(limit / 3) + Math.floor(limit / 5)}$`, `$${Math.floor(limit / 15)}$`, `$${count - 1}$`];
        topic = "Đếm và chia hết";
        explanation = `Dùng nguyên tắc cộng trừ: $\\lfloor${limit}/3\\rfloor+\\lfloor${limit}/5\\rfloor-\\lfloor${limit}/15\\rfloor=${count}$.`;
      } else if (khoi === "7" && type === 0) {
        const value = 4 + variant * 2;
        question = `Tính $\\left(-\\frac{${value}}{3}+\\frac{${value}}{6}\\right)\\times(-6)$.`;
        answer = `$${value}$`;
        wrong = [`$-${value}$`, `$${value / 2}$`, `$${value * 2}$`];
        topic = "Số hữu tỉ";
        explanation = `$-\\frac{${value}}{3}+\\frac{${value}}{6}=-\\frac{${value}}{6}$; nhân với $-6$ được $${value}$.`;
      } else if (khoi === "7" && type === 1) {
        const scale = 4 + variant * 2;
        const total = 10 * scale;
        const greatest = 5 * scale;
        question = `Ba lớp quyên góp sách theo tỉ lệ $2:3:5$, tổng cộng $${total}$ quyển. Lớp quyên góp nhiều nhất được bao nhiêu quyển?`;
        answer = `$${greatest}$ quyển`;
        wrong = [`$${2 * scale}$ quyển`, `$${3 * scale}$ quyển`, `$${4 * scale}$ quyển`];
        topic = "Tỉ lệ thức và ứng dụng";
        explanation = `Tổng số phần là 10, mỗi phần bằng $${total}:10=${scale}$. Lớp nhiều nhất có $5\\times${scale}=${greatest}$ quyển.`;
      } else if (khoi === "7" && type === 2) {
        const ratios = [[2, 3, 4], [1, 2, 3], [3, 4, 5], [2, 5, 5], [1, 1, 2]][variant];
        const greatest = Math.max(...ratios);
        const angle = 180 * greatest / ratios.reduce((sum, part) => sum + part, 0);
        question = `Ba góc của một tam giác tỉ lệ với $${ratios.join(":")}$. Góc lớn nhất bằng bao nhiêu?`;
        answer = `$${angle}^\\circ$`;
        wrong = [`$${angle - 15}^\\circ$`, `$${angle + 15}^\\circ$`, `$${angle + 30}^\\circ$`];
        topic = "Góc tam giác và tỉ lệ";
        explanation = `Góc lớn nhất bằng $180^\\circ\\times\\frac{${greatest}}{${ratios.reduce((sum, part) => sum + part, 0)}}=${angle}^\\circ$.`;
      } else if (khoi === "7") {
        const totalWork = [72, 90, 120, 60, 144][variant];
        const machineCount = [6, 9, 12, 5, 8][variant];
        const answerHours = totalWork / machineCount;
        question = `Một công việc cần $${totalWork}$ máy-giờ. Nếu dùng $${machineCount}$ máy cùng năng suất, cần bao nhiêu giờ?`;
        answer = `$${answerHours}$ giờ`;
        wrong = [`$${totalWork}$ giờ`, `$${answerHours + 1}$ giờ`, `$${answerHours + 3}$ giờ`];
        topic = "Đại lượng tỉ lệ nghịch";
        explanation = `Thời gian cần thiết là $${totalWork}:${machineCount}=${answerHours}$ giờ.`;
      } else if (khoi === "8" && type === 0) {
        const coefficient = 2 + variant;
        const offset = 3 + variant;
        const constant = 4 + variant * 2;
        const root = 5 + variant * 2;
        const right = coefficient * (root - offset) + constant;
        question = `Giải phương trình $${coefficient}(x-${offset})+${constant}=${right}$.`;
        answer = `$x=${root}$`;
        wrong = [`$x=${root + 1}$`, `$x=${right}$`, `$x=${root - offset}$`];
        topic = "Phương trình có ngoặc";
        explanation = `Chuyển vế và chia hệ số: $${coefficient}(x-${offset})=${right - constant}$, suy ra $x=${root}$.`;
      } else if (khoi === "8" && type === 1) {
        const scale = 2 + variant;
        const a = 3 * scale;
        const b = 4 * scale;
        const hypotenuse = 5 * scale;
        question = `Một tam giác vuông có hai cạnh góc vuông dài $${a}$ cm và $${b}$ cm. Tính chu vi tam giác.`;
        answer = `$${a + b + hypotenuse}$ cm`;
        wrong = [`$${a + b}$ cm`, `$${2 * (a + b)}$ cm`, `$${hypotenuse + a}$ cm`];
        topic = "Định lý Pythagore";
        explanation = `Cạnh huyền là $\\sqrt{${a}^2+${b}^2}=${hypotenuse}$ cm, nên chu vi là $${a}+${b}+${hypotenuse}=${a + b + hypotenuse}$ cm.`;
      } else if (khoi === "8" && type === 2) {
        const firstRoot = 2 + variant;
        const secondRoot = firstRoot + 3 + variant;
        const sum = firstRoot + secondRoot;
        const product = firstRoot * secondRoot;
        question = `Phân tích đa thức $x^2-${sum}x+${product}$ thành nhân tử.`;
        answer = `$(x-${firstRoot})(x-${secondRoot})$`;
        wrong = [`$(x+${firstRoot})(x+${secondRoot})$`, `$(x-${sum})(x-${product})$`, `$(x-${firstRoot})^2$`];
        topic = "Phân tích đa thức thành nhân tử";
        explanation = `Hai số có tổng $${sum}$ và tích $${product}$ là $${firstRoot}$ và $${secondRoot}$, nên đa thức bằng $(x-${firstRoot})(x-${secondRoot})$.`;
      } else if (khoi === "8") {
        const originalPrice = 500 + variant * 100;
        const finalPrice = Math.round(originalPrice * 0.8 * 1.1);
        question = `Một món hàng giá $${originalPrice}$ nghìn đồng, giảm 20% rồi tăng 10% trên giá mới. Giá cuối là bao nhiêu?`;
        answer = `$${finalPrice}$ nghìn đồng`;
        wrong = [`$${originalPrice * 0.9}$ nghìn đồng`, `$${originalPrice * 0.8}$ nghìn đồng`, `$${originalPrice}$ nghìn đồng`];
        topic = "Phần trăm liên tiếp";
        explanation = `Giá cuối là $${originalPrice}\\times0{,}8\\times1{,}1=${finalPrice}$ nghìn đồng.`;
      } else if (khoi === "9" && type === 0) {
        const firstRoot = 2 + variant;
        const secondRoot = firstRoot + 4;
        const sum = firstRoot + secondRoot;
        const product = firstRoot * secondRoot;
        question = `Phương trình $x^2-${sum}x+${product}=0$ có hai nghiệm. Nghiệm lớn hơn là bao nhiêu?`;
        answer = `$${secondRoot}$`;
        wrong = [`$${firstRoot}$`, `$${sum}$`, `$-${secondRoot}$`];
        topic = "Phương trình bậc hai";
        explanation = `$x^2-${sum}x+${product}=(x-${firstRoot})(x-${secondRoot})$, nên nghiệm lớn hơn là $${secondRoot}$.`;
      } else if (khoi === "9" && type === 1) {
        const vertexX = 2 + variant;
        const minimum = -3 - variant;
        const coefficient = 1 + (variant % 3);
        question = `Hàm số $y=${coefficient}(x-${vertexX})^2${minimum < 0 ? minimum : `+${minimum}`}$. Giá trị nhỏ nhất của hàm số là bao nhiêu?`;
        answer = `$${minimum}$`;
        wrong = [`$${vertexX}$`, `$${minimum + 1}$`, `$${-minimum}$`];
        topic = "Hàm số bậc hai";
        explanation = `Vì $(x-${vertexX})^2\\ge0$ và hệ số ${coefficient} dương, giá trị nhỏ nhất là $${minimum}$ khi $x=${vertexX}$.`;
      } else if (khoi === "9" && type === 2) {
        const sum = 18 + variant * 2;
        const difference = 4 + variant * 2;
        const larger = (sum + difference) / 2;
        const smaller = (sum - difference) / 2;
        question = `Hai số có tổng $${sum}$ và hiệu $${difference}$. Số lớn bằng bao nhiêu?`;
        answer = `$${larger}$`;
        wrong = [`$${smaller}$`, `$${sum - difference}$`, `$${sum}$`];
        topic = "Lập hệ phương trình";
        explanation = `Số lớn bằng $(\\text{tổng} + \\text{hiệu}):2=(${sum}+${difference}):2=${larger}$.`;
      } else {
        const [radius, halfChord, distance] = [[13, 5, 12], [10, 6, 8], [17, 8, 15], [25, 7, 24], [13, 12, 5]][variant];
        question = `Đường tròn bán kính $${radius}$ cm có dây AB dài $${2 * halfChord}$ cm. Khoảng cách từ tâm đến dây là bao nhiêu?`;
        answer = `$${distance}$ cm`;
        wrong = [`$${radius - halfChord}$ cm`, `$${Math.sqrt(radius * radius + halfChord * halfChord)}$ cm`, `$${halfChord}$ cm`];
        topic = "Hình học đường tròn";
        explanation = `Đường vuông góc từ tâm chia đôi dây. Theo Pythagore, khoảng cách là $\\sqrt{${radius}^2-${halfChord}^2}=${distance}$ cm.`;
      }
  
      questions.push(taoCauTracNghiem(question, answer, wrong, topic, explanation, { challenge: true }));
    }
  
    return questions;
  }

  function moRongKHTNBoSung(khoi) {
    const questionsByGrade = {
      "6": [
        ["Kính hiển vi có vật kính 10× và thị kính 5×. Độ phóng đại toàn phần là bao nhiêu?", "50×", ["15×", "25×", "100×"], "Sử dụng kính hiển vi", "Độ phóng đại toàn phần bằng tích độ phóng đại vật kính và thị kính: 10 × 5 = 50."],
        ["Muốn tách cát không tan ra khỏi nước, phương pháp phù hợp nhất là gì?", "Lọc", ["Cô cạn", "Chưng cất", "Dùng nam châm"], "Tách chất khỏi hỗn hợp", "Cát không tan và có hạt rắn nên có thể giữ lại trên giấy lọc."],
        ["Muốn thu lại muối ăn từ nước muối, có thể dùng cách nào?", "Cô cạn nước", ["Lọc qua giấy", "Dùng nam châm", "Để yên cho muối nổi"], "Tách chất khỏi hỗn hợp", "Khi nước bay hơi, muối hòa tan còn lại trong dụng cụ."],
        ["Một vật có khối lượng 180 g và thể tích 60 cm³. Khối lượng riêng của vật là bao nhiêu?", "3 g/cm³", ["0,33 g/cm³", "120 g/cm³", "10 800 g/cm³"], "Khối lượng riêng", "D = m : V = 180 : 60 = 3 g/cm³."],
        ["Mực nước trong bình tăng từ 50 mL lên 74 mL khi thả chìm một viên đá. Thể tích viên đá là bao nhiêu?", "24 cm³", ["50 cm³", "74 cm³", "124 cm³"], "Đo thể tích vật rắn", "Thể tích vật bằng phần thể tích nước dâng lên: 74 − 50 = 24 mL = 24 cm³."],
        ["Đèn pin dùng pin đang sáng. Năng lượng được chuyển hóa chủ yếu theo trình tự nào?", "Hóa năng → điện năng → quang năng", ["Quang năng → hóa năng → âm năng", "Nhiệt năng → hóa năng → điện năng", "Điện năng → hóa năng → cơ năng"], "Chuyển hóa năng lượng", "Pin cung cấp điện năng từ hóa năng; bóng đèn chuyển điện năng thành ánh sáng và một phần nhiệt."],
        ["Trong chuỗi thức ăn cỏ → châu chấu → ếch, sinh vật nào nhận năng lượng trực tiếp từ cỏ?", "Châu chấu", ["Ếch", "Đất", "Nấm"], "Chuỗi thức ăn", "Mũi tên biểu thị chiều truyền vật chất và năng lượng từ thức ăn sang sinh vật tiêu thụ."],
        ["Một vật có khối lượng riêng 0,8 g/cm³ được thả vào nước có khối lượng riêng khoảng 1 g/cm³. Vật sẽ như thế nào?", "Nổi một phần trên mặt nước", ["Chìm hoàn toàn", "Tan ngay trong nước", "Không chịu lực đẩy"], "Khối lượng riêng và sự nổi", "Vật có khối lượng riêng nhỏ hơn nước nên có thể nổi trên mặt nước."]
      ],
      "7": [
        ["Một bạn đi 150 m trong 25 s rồi đi tiếp 210 m trong 35 s. Tốc độ trung bình cả hành trình là bao nhiêu?", "6 m/s", ["7 m/s", "12 m/s", "360 m/s"], "Tốc độ trung bình", "Tốc độ trung bình = tổng quãng đường : tổng thời gian = (150 + 210) : (25 + 35) = 6 m/s."],
        ["Một nguồn âm dao động 440 lần trong 1 giây. Tần số dao động là bao nhiêu?", "440 Hz", ["1 Hz", "220 Hz", "441 Hz"], "Tần số âm", "Tần số là số dao động trong một giây, đơn vị là hertz (Hz)."],
        ["Tia sáng chiếu tới gương phẳng với góc tới 35°. Góc phản xạ bằng bao nhiêu?", "35°", ["55°", "70°", "145°"], "Phản xạ ánh sáng", "Định luật phản xạ ánh sáng cho biết góc phản xạ bằng góc tới."],
        ["Trong thí nghiệm, cây được che tối một phần nhưng các điều kiện khác không đổi. Yếu tố nào được thay đổi trực tiếp?", "Cường độ ánh sáng cây nhận được", ["Số lượng tế bào của cây", "Thành phần di truyền", "Độ dài ngày trong năm"], "Quang hợp", "Che một phần cây làm thay đổi lượng ánh sáng đến phần đó; đây là yếu tố ảnh hưởng đến quang hợp."],
        ["Một chiếc thìa kim loại nóng dần lên khi đặt một đầu vào cốc nước nóng. Nhiệt truyền dọc thìa chủ yếu bằng cách nào?", "Dẫn nhiệt", ["Đối lưu", "Bức xạ", "Bay hơi"], "Truyền nhiệt", "Trong chất rắn, nhiệt truyền từ vùng nóng sang vùng lạnh chủ yếu bằng dẫn nhiệt."],
        ["Hai cực Bắc của hai nam châm đặt gần nhau sẽ có tương tác nào?", "Đẩy nhau", ["Hút nhau", "Không tác dụng lực", "Luôn quay thành cực Nam"], "Lực từ", "Hai cực cùng tên của nam châm đẩy nhau; hai cực khác tên hút nhau."],
        ["Tế bào cần oxygen để phân giải chất hữu cơ và giải phóng năng lượng. Quá trình đó là gì?", "Hô hấp tế bào", ["Quang hợp", "Thoát hơi nước", "Sinh sản vô tính"], "Hô hấp tế bào", "Hô hấp tế bào giải phóng năng lượng từ chất hữu cơ; ở nhiều sinh vật, quá trình này sử dụng oxygen."],
        ["Một vật đi được 90 m trong 15 s. Nếu chuyển động đều, trong 10 s tiếp theo vật đi được bao nhiêu mét?", "60 m", ["6 m", "75 m", "150 m"], "Chuyển động đều", "Tốc độ là 90 : 15 = 6 m/s; trong 10 s vật đi được 6 × 10 = 60 m."]
      ],
      "8": [
        ["Lực 400 N tác dụng đều lên diện tích 0,02 m². Áp suất bằng bao nhiêu?", "20 000 Pa", ["200 Pa", "8 000 Pa", "20 Pa"], "Áp suất", "p = F : S = 400 : 0,02 = 20 000 Pa."],
        ["Một vật có khối lượng riêng 0,75 g/cm³ được thả vào nước. Nhận định nào phù hợp?", "Vật có xu hướng nổi", ["Vật chắc chắn chìm vì nhẹ", "Vật không chịu lực đẩy", "Khối lượng riêng của nước nhỏ hơn vật"], "Khối lượng riêng và lực đẩy", "Vật có khối lượng riêng nhỏ hơn nước nên có xu hướng nổi."],
        ["Cân bằng phương trình H₂ + O₂ → H₂O bằng bộ hệ số tối giản nào?", "2 : 1 : 2", ["1 : 1 : 1", "1 : 2 : 1", "2 : 2 : 1"], "Phương trình hóa học", "Hai phân tử H₂O cần 4 nguyên tử H và 2 nguyên tử O, nên phương trình là 2H₂ + O₂ → 2H₂O."],
        ["Có 9 g nước, biết khối lượng mol của nước là 18 g/mol. Số mol nước là bao nhiêu?", "0,5 mol", ["2 mol", "9 mol", "27 mol"], "Mol", "n = m : M = 9 : 18 = 0,5 mol."],
        ["Hòa tan 15 g muối để thu được 150 g dung dịch. Nồng độ phần trăm là bao nhiêu?", "10%", ["1%", "15%", "90%"], "Nồng độ dung dịch", "C% = 15 : 150 × 100% = 10%."],
        ["Dung dịch có pH = 3 được phân loại như thế nào?", "Có tính acid", ["Trung tính", "Có tính base", "Không chứa nước"], "Thang pH", "Dung dịch có pH nhỏ hơn 7 có tính acid."],
        ["Một lực 60 N tác dụng lên bề mặt 0,5 m². Áp suất tác dụng là bao nhiêu?", "120 Pa", ["30 Pa", "60,5 Pa", "240 Pa"], "Áp suất", "p = F : S = 60 : 0,5 = 120 Pa."],
        ["Khi acid phản ứng vừa đủ với base, hai nhóm sản phẩm thường gặp là gì?", "Muối và nước", ["Kim loại và oxygen", "Acid và hydrogen", "Chỉ có nước"], "Phản ứng trung hòa", "Phản ứng trung hòa acid-base tạo muối và nước."]
      ],
      "9": [
        ["Hai điện trở 4 Ω và 6 Ω mắc nối tiếp vào nguồn 20 V. Cường độ dòng điện trong mạch là bao nhiêu?", "2 A", ["0,5 A", "10 A", "200 A"], "Mạch điện nối tiếp", "Điện trở tương đương là 4 + 6 = 10 Ω; theo định luật Ohm, I = 20 : 10 = 2 A."],
        ["Hai điện trở 6 Ω mắc song song. Điện trở tương đương bằng bao nhiêu?", "3 Ω", ["12 Ω", "6 Ω", "36 Ω"], "Mạch điện song song", "Hai điện trở bằng nhau R mắc song song có điện trở tương đương R/2 = 3 Ω."],
        ["Phép lai Aa × aa tạo đời con. Xác suất con có kiểu gene aa là bao nhiêu?", "1/2", ["1/4", "3/4", "1"], "Di truyền Mendel", "Cơ thể Aa tạo giao tử A và a; cơ thể aa chỉ tạo giao tử a, nên một nửa hợp tử là aa."],
        ["Một thiết bị dùng hiệu điện thế 12 V và dòng điện 2 A. Công suất điện là bao nhiêu?", "24 W", ["6 W", "14 W", "48 W"], "Công suất điện", "P = U × I = 12 × 2 = 24 W."],
        ["Vật đặt ngoài điểm 2F của thấu kính hội tụ tạo ảnh thật có tính chất nào?", "Ảnh ngược chiều và nhỏ hơn vật", ["Ảnh cùng chiều và lớn hơn vật", "Ảnh ảo, cùng chiều", "Không thể tạo ảnh"], "Thấu kính hội tụ", "Khi vật đặt ngoài 2F, ảnh thật nằm giữa F và 2F, ngược chiều và nhỏ hơn vật."],
        ["Trong phép lai Aa × Aa, xác suất đời con có kiểu hình lặn (giả sử A trội hoàn toàn) là bao nhiêu?", "1/4", ["1/2", "3/4", "1"], "Quy luật phân li", "Tỉ lệ kiểu gene là 1 AA : 2 Aa : 1 aa; kiểu hình lặn chỉ có ở aa, chiếm 1/4."],
        ["Trong chuỗi thức ăn, năng lượng truyền chủ yếu theo hướng nào?", "Từ sinh vật sản xuất đến các bậc tiêu thụ", ["Từ sinh vật tiêu thụ về Mặt Trời", "Luôn tuần hoàn nguyên vẹn", "Chỉ truyền giữa các động vật ăn thịt"], "Dòng năng lượng hệ sinh thái", "Năng lượng thường đi từ sinh vật sản xuất qua các bậc tiêu thụ và giảm dần qua mỗi bậc."],
        ["Một mạch có hiệu điện thế 9 V và điện trở 3 Ω. Cường độ dòng điện là bao nhiêu?", "3 A", ["0,33 A", "6 A", "27 A"], "Định luật Ohm", "Theo định luật Ohm, I = U : R = 9 : 3 = 3 A."]
      ]
    };
    const rows = questionsByGrade[khoi];
    if (!rows) throw new Error(`Không có bộ câu hỏi KHTN bổ sung cho khối ${khoi}.`);
    return rows.map(([question, answer, wrong, topic, explanation]) =>
      taoCauTracNghiem(question, answer, wrong, topic, explanation, { challenge: true })
    );
  }
  
  function moRongBoTroToan(khoi, topic) {
    const questions = [];
    if (khoi === "6" && topic === "Chu vi hình chữ nhật") {
      for (let index = 0; index < 20; index += 1) {
        const length = 8 + index;
        const width = 3 + (index % 7);
        const perimeter = 2 * (length + width);
        questions.push(taoCauTracNghiem(
          `Hình chữ nhật dài $${length}\\,\\text{cm}$, rộng $${width}\\,\\text{cm}$. Chu vi bằng bao nhiêu?`,
          `$${perimeter}\\,\\text{cm}$`,
          [`$${length + width}\\,\\text{cm}$`, `$${length * width}\\,\\text{cm}$`, `$${2 * length + width}\\,\\text{cm}$`],
          topic,
          `$P=2(a+b)=2(${length}+${width})=${perimeter}\\,\\text{cm}$.`,
          { challenge: index % 5 === 4 }
        ));
      }
    } else if (khoi === "6" && topic === "Bội chung") {
      for (let index = 0; index < 20; index += 1) {
        const first = 4 + index;
        const second = 6 + (index % 9);
        let a = first;
        let b = second;
        while (b !== 0) [a, b] = [b, a % b];
        const leastCommonMultiple = (first * second) / a;
        questions.push(taoCauTracNghiem(
          `Tìm số tự nhiên nhỏ nhất khác $0$ chia hết cho cả $${first}$ và $${second}$.`,
          `$${leastCommonMultiple}$`,
          [`$${a}$`, `$${first * second}$`, `$${leastCommonMultiple + first}$`],
          topic,
          `$\\operatorname{BCNN}(${first},${second})=${leastCommonMultiple}$.`,
          { challenge: index % 5 === 4 }
        ));
      }
    }
    return questions;
  }
  
  function moRongKHTN(khoi) {
    const questions = [];
    for (let index = 0; index < 35; index += 1) {
      let question;
      let answer;
      let wrong;
      let topic;
      let explanation;
      let listenText;
      if (khoi === "6") {
        const density = 2 + (index % 8);
        const volume = 3 + (index % 7);
        const mass = density * volume;
        question = `Vật có khối lượng $${mass}\\,\\text{g}$ và thể tích $${volume}\\,\\text{cm}^3$. Khối lượng riêng là bao nhiêu?`;
        answer = `$${density}\\,\\text{g/cm}^3$`;
        wrong = [`$${density - 1}\\,\\text{g/cm}^3$`, `$${density + 1}\\,\\text{g/cm}^3$`, `$${density + 2}\\,\\text{g/cm}^3$`];
        topic = "Khối lượng riêng";
        explanation = `$D=\\frac{m}{V}=\\frac{${mass}}{${volume}}=${density}\\,\\text{g/cm}^3$.`;
        listenText = `Vật có khối lượng ${mass} gam và thể tích ${volume} xăng-ti-mét khối. Khối lượng riêng là bao nhiêu?`;
      } else if (khoi === "7") {
        const speed = 2 + (index % 12);
        const time = 5 + (index % 9) * 5;
        const distance = speed * time;
        question = `Một người đi được $${distance}\\,\\text{m}$ trong $${time}\\,\\text{s}$. Tốc độ bằng bao nhiêu?`;
        answer = `$${speed}\\,\\text{m/s}$`;
        wrong = [`$${speed + 2}\\,\\text{m/s}$`, `$${distance + time}\\,\\text{m/s}$`, `$${speed + 3}\\,\\text{m/s}$`];
        topic = "Tốc độ";
        explanation = `$v=\\frac{s}{t}=\\frac{${distance}}{${time}}=${speed}\\,\\text{m/s}$.`;
        listenText = `Một người đi được ${distance} mét trong ${time} giây. Tốc độ là bao nhiêu?`;
      } else if (khoi === "8") {
        const force = 20 + index * 5;
        const area = 1 + (index % 8);
        const pressure = force / area;
        question = `Lực $${force}\\,\\text{N}$ tác dụng lên diện tích $${area}\\,\\text{m}^2$. Áp suất bằng bao nhiêu?`;
        answer = `$${pressure}\\,\\text{Pa}$`;
        wrong = [`$${force * area + 1}\\,\\text{Pa}$`, `$${force + area + 2}\\,\\text{Pa}$`, `$${pressure + 5}\\,\\text{Pa}$`];
        topic = "Áp suất";
        explanation = `$p=\\frac{F}{S}=\\frac{${force}}{${area}}=${pressure}\\,\\text{Pa}$.`;
        listenText = `Lực ${force} niu-tơn tác dụng lên diện tích ${area} mét vuông. Áp suất bằng bao nhiêu?`;
      } else {
        const voltage = 6 + (index % 10) * 3;
        const resistance = 2 + (index % 8);
        const current = voltage / resistance;
        question = `Mạch điện có hiệu điện thế $${voltage}\\,\\text{V}$ và điện trở $${resistance}\\,\\Omega$. Cường độ dòng điện bằng bao nhiêu?`;
        answer = `$${current}\\,\\text{A}$`;
        wrong = [`$${voltage * resistance}\\,\\text{A}$`, `$${voltage + resistance}\\,\\text{A}$`, `$${current + 2}\\,\\text{A}$`];
        topic = "Định luật Ohm";
        explanation = `$I=\\frac{U}{R}=\\frac{${voltage}}{${resistance}}=${current}\\,\\text{A}$.`;
        listenText = `Mạch điện có hiệu điện thế ${voltage} vôn và điện trở ${resistance} ôm. Cường độ dòng điện bằng bao nhiêu?`;
      }
      questions.push(taoCauTracNghiem(question, answer, wrong, topic, explanation, {
        challenge: index % 5 === 4,
        listenText
      }));
    }
    return questions.concat(moRongKHTNBoSung(khoi));
  }
  
  function moRongKHTNBoMon(khoi, phanMon) {
    const duLieu = {
      hoa: [
        [
          ["Trong bình mẫu A, chất nào là chất tinh khiết?", "Nước cất", ["Nước biển", "Không khí", "Nước đường"], "Chất tinh khiết và hỗn hợp", "Nước cất chỉ gồm một chất; các mẫu còn lại là hỗn hợp."],
          ["Mẫu nào là chất tinh khiết: đồng nguyên chất hay đồng thau?", "Đồng nguyên chất", ["Đồng thau", "Nước sông", "Không khí"], "Chất tinh khiết và hỗn hợp", "Đồng nguyên chất gồm một chất; đồng thau là hợp kim."],
          ["Mẫu nào sau đây là hỗn hợp?", "Nước muối", ["Khí oxygen tinh khiết", "Vàng nguyên chất", "Nước cất"], "Chất tinh khiết và hỗn hợp", "Nước muối gồm nước và muối hòa tan."],
          ["Không khí được xếp vào loại nào?", "Hỗn hợp", ["Chất tinh khiết", "Nguyên tố hóa học", "Kim loại"], "Chất tinh khiết và hỗn hợp", "Không khí gồm nhiều chất khí trộn lẫn."],
          ["Nước đường thuộc loại nào?", "Hỗn hợp", ["Chất tinh khiết", "Đơn chất", "Kim loại"], "Chất tinh khiết và hỗn hợp", "Nước đường có nước và đường hòa tan."],
          ["Mẫu nào chỉ gồm một chất?", "Muối ăn tinh khiết", ["Nước biển", "Sữa", "Đất"], "Chất tinh khiết và hỗn hợp", "Muối ăn tinh khiết chỉ gồm một chất."],
          ["Nước khoáng đóng chai thường được xếp vào loại nào?", "Hỗn hợp", ["Chất tinh khiết", "Đơn chất", "Kim loại"], "Chất tinh khiết và hỗn hợp", "Nước khoáng có nước cùng một số chất khoáng hòa tan."]
        ],
        [
          ["Muốn thu muối ăn từ nước muối, nên dùng cách nào?", "Cô cạn nước", ["Lọc qua giấy lọc", "Dùng nam châm", "Lắng rồi gạn"], "Tách chất khỏi hỗn hợp", "Nước bay hơi khi cô cạn, muối còn lại trong dụng cụ."],
          ["Để tách cát không tan khỏi nước, cách phù hợp là gì?", "Lọc", ["Cô cạn", "Dùng nam châm", "Chưng cất"], "Tách chất khỏi hỗn hợp", "Cát không tan bị giữ lại trên giấy lọc."],
          ["Có thể tách mạt sắt ra khỏi cát bằng cách nào?", "Dùng nam châm", ["Lọc với giấy", "Cô cạn", "Để bay hơi"], "Tách chất khỏi hỗn hợp", "Mạt sắt bị nam châm hút, còn cát thì không."],
          ["Muốn thu nước sạch từ nước muối, phương pháp nào phù hợp?", "Chưng cất", ["Lọc thông thường", "Dùng nam châm", "Lắng"], "Tách chất khỏi hỗn hợp", "Nước bay hơi rồi được ngưng tụ, muối ở lại."],
          ["Dầu ăn nổi trên nước. Có thể tách hai lớp chất lỏng này bằng cách nào?", "Gạn lớp dầu", ["Dùng nam châm", "Cô cạn cả hai", "Lọc bằng giấy"], "Tách chất khỏi hỗn hợp", "Dầu không tan và nổi thành lớp riêng trên mặt nước."],
          ["Muốn tách bã trà ra khỏi nước trà, cách đơn giản là gì?", "Lọc", ["Dùng nam châm", "Chưng cất", "Cô cạn"], "Tách chất khỏi hỗn hợp", "Bã trà là chất rắn có thể được giữ lại khi lọc."],
          ["Để thu tinh thể đường từ dung dịch đường, cần làm gì?", "Cô cạn từ từ dung dịch", ["Dùng nam châm", "Lọc qua giấy", "Thêm cát"], "Tách chất khỏi hỗn hợp", "Nước bay hơi dần, đường kết tinh còn lại."]
        ],
        [
          ["Công thức hóa học của nước là gì?", "H₂O", ["CO₂", "O₂", "NaCl"], "Nguyên tử và phân tử", "Một phân tử nước gồm hai nguyên tử hydrogen và một nguyên tử oxygen."],
          ["Khí carbon dioxide có công thức nào?", "CO₂", ["O₂", "H₂O", "NaCl"], "Nguyên tử và phân tử", "Carbon dioxide gồm carbon và oxygen, có công thức CO₂."],
          ["Kí hiệu hóa học của oxygen là gì?", "O", ["Ox", "Og", "On"], "Nguyên tố hóa học", "Kí hiệu hóa học của nguyên tố oxygen là O."],
          ["Kí hiệu hóa học của hydrogen là gì?", "H", ["Hy", "He", "Hg"], "Nguyên tố hóa học", "Kí hiệu hóa học của nguyên tố hydrogen là H."],
          ["Muối ăn sodium chloride có công thức nào?", "NaCl", ["HCl", "CO₂", "H₂O"], "Nguyên tử và phân tử", "Sodium chloride có công thức hóa học là NaCl."],
          ["Khí oxygen thường tồn tại dưới dạng phân tử nào?", "O₂", ["O", "O₃", "CO₂"], "Nguyên tử và phân tử", "Mỗi phân tử oxygen thường gồm hai nguyên tử O."],
          ["Kí hiệu hóa học của carbon là gì?", "C", ["Ca", "Co", "Cu"], "Nguyên tố hóa học", "Kí hiệu C là của carbon; Ca, Co và Cu là các nguyên tố khác."]
        ],
        [
          ["Hiện tượng nào là biến đổi hóa học?", "Sắt bị gỉ", ["Nước đá tan", "Nước bay hơi", "Đường tan trong nước"], "Biến đổi hóa học", "Sắt gỉ tạo thành chất mới nên là biến đổi hóa học."],
          ["Đốt cháy tờ giấy tạo ra tro. Đây là biến đổi gì?", "Biến đổi hóa học", ["Biến đổi vật lí", "Sự nóng chảy", "Sự hòa tan"], "Biến đổi hóa học", "Khi cháy, giấy tạo ra tro và khí mới."],
          ["Nước đá tan thành nước lỏng là biến đổi gì?", "Biến đổi vật lí", ["Biến đổi hóa học", "Sự cháy", "Sự gỉ"], "Biến đổi vật lí", "Chất vẫn là nước, chỉ thay đổi trạng thái."],
          ["Đường tan trong nước tạo thành dung dịch. Đây chủ yếu là biến đổi gì?", "Biến đổi vật lí", ["Biến đổi hóa học", "Sự cháy", "Sự oxi hóa"], "Biến đổi vật lí", "Đường hòa tan nhưng không tạo thành chất mới."],
          ["Khi nến cháy, có tạo thành chất mới không?", "Có, nên là biến đổi hóa học", ["Không, chỉ đổi hình dạng", "Không, chỉ nóng chảy", "Không, chỉ hòa tan"], "Biến đổi hóa học", "Sáp nến cháy tạo ra các chất mới."],
          ["Sữa để lâu bị chua là dấu hiệu của loại biến đổi nào?", "Biến đổi hóa học", ["Biến đổi vật lí", "Sự đông đặc", "Sự bay hơi"], "Biến đổi hóa học", "Quá trình làm sữa chua tạo ra các chất mới."],
          ["Bẻ nhỏ viên phấn nhưng không tạo chất mới là biến đổi gì?", "Biến đổi vật lí", ["Biến đổi hóa học", "Sự cháy", "Sự phân hủy"], "Biến đổi vật lí", "Phấn chỉ thay đổi kích thước, bản chất chất không đổi."]
        ],
        [
          ["Dung dịch acid làm giấy quỳ tím chuyển sang màu gì?", "Đỏ", ["Xanh", "Tím đậm", "Không màu"], "Acid và base", "Acid làm quỳ tím chuyển đỏ."],
          ["Dung dịch base làm giấy quỳ tím chuyển sang màu gì?", "Xanh", ["Đỏ", "Vàng", "Không màu"], "Acid và base", "Base làm quỳ tím chuyển xanh."],
          ["Dung dịch nào thường có tính acid?", "Giấm ăn", ["Nước xà phòng", "Nước vôi trong", "Dung dịch baking soda"], "Acid và base", "Giấm ăn chứa acid acetic."],
          ["Khi acid phản ứng với base, sản phẩm thường có gì?", "Muối và nước", ["Chỉ có oxygen", "Chỉ có kim loại", "Cát và nước"], "Acid và base", "Phản ứng trung hòa tạo muối và nước."],
          ["Chất nào có tính base trong các lựa chọn sau?", "Nước vôi trong", ["Nước chanh", "Giấm ăn", "Nước có gas"], "Acid và base", "Nước vôi trong có tính base."],
          ["Nước chanh có vị chua chủ yếu do chứa chất nào?", "Acid", ["Base", "Muối ăn", "Kim loại"], "Acid và base", "Nước chanh chứa acid citric."],
          ["Để nhận biết acid bằng quỳ tím, ta quan sát hiện tượng nào?", "Quỳ tím hóa đỏ", ["Quỳ tím hóa xanh", "Quỳ tím hóa đen", "Quỳ tím biến mất"], "Acid và base", "Acid làm quỳ tím chuyển đỏ."]
        ]
      ],
      sinh: [
        [
          ["Đơn vị cấu tạo cơ bản của cơ thể sống là gì?", "Tế bào", ["Mô", "Cơ quan", "Hệ cơ quan"], "Tế bào", "Tế bào là đơn vị cấu tạo và chức năng cơ bản của cơ thể sống."],
          ["Bộ phận nào điều khiển nhiều hoạt động của tế bào?", "Nhân tế bào", ["Thành tế bào", "Không bào", "Màng ngoài cơ thể"], "Tế bào", "Nhân chứa vật chất di truyền và điều khiển hoạt động của tế bào."],
          ["Bộ phận nào bao bọc và kiểm soát trao đổi chất của tế bào?", "Màng tế bào", ["Lục lạp", "Nhân", "Rễ"], "Tế bào", "Màng tế bào bao bọc tế bào và điều hòa trao đổi chất."],
          ["Bào quan nào chứa diệp lục ở tế bào thực vật?", "Lục lạp", ["Nhân tế bào", "Màng tế bào", "Ti thể"], "Tế bào thực vật", "Lục lạp chứa diệp lục, tham gia quang hợp."],
          ["Cấu trúc nào thường có ở tế bào thực vật mà tế bào động vật không có?", "Thành tế bào", ["Màng tế bào", "Tế bào chất", "Nhân tế bào"], "Tế bào thực vật", "Tế bào thực vật có thành tế bào bên ngoài màng tế bào."],
          ["Tế bào chất nằm ở đâu?", "Giữa màng tế bào và nhân", ["Bên ngoài cơ thể", "Bên ngoài thành tế bào", "Chỉ trong nhân"], "Tế bào", "Tế bào chất nằm giữa màng tế bào và nhân."],
          ["Cơ thể đơn bào được cấu tạo từ bao nhiêu tế bào?", "Một tế bào", ["Hai tế bào", "Nhiều mô", "Nhiều cơ quan"], "Tổ chức cơ thể sống", "Cơ thể đơn bào chỉ gồm một tế bào."]
        ],
        [
          ["Cơ quan nào của cây hấp thụ nước và muối khoáng chủ yếu?", "Rễ", ["Lá", "Hoa", "Quả"], "Cơ quan thực vật", "Rễ hấp thụ nước và muối khoáng từ đất."],
          ["Cơ quan nào chủ yếu thực hiện quang hợp ở cây?", "Lá", ["Rễ", "Hoa", "Hạt"], "Quang hợp", "Lá chứa nhiều lục lạp nên là cơ quan quang hợp chủ yếu."],
          ["Mạch gỗ vận chuyển chủ yếu chất gì từ rễ lên lá?", "Nước và muối khoáng", ["Đường từ lá xuống rễ", "Oxygen vào đất", "Hạt phấn"], "Vận chuyển ở thực vật", "Mạch gỗ vận chuyển nước và muối khoáng từ rễ lên các bộ phận."],
          ["Bộ phận nào thường hút nước từ đất vào cây?", "Lông hút của rễ", ["Cánh hoa", "Lá non", "Quả"], "Cơ quan thực vật", "Lông hút làm tăng diện tích tiếp xúc với đất để hấp thụ nước."],
          ["Chất màu xanh giúp lá hấp thụ ánh sáng là gì?", "Diệp lục", ["Hemoglobin", "Tinh bột", "Cellulose"], "Quang hợp", "Diệp lục hấp thụ năng lượng ánh sáng cho quang hợp."],
          ["Hạt thường cần điều kiện nào để nảy mầm?", "Nước, không khí và nhiệt độ thích hợp", ["Không khí hoàn toàn khô", "Thiếu oxygen", "Ánh sáng mạnh trong mọi trường hợp"], "Sinh trưởng thực vật", "Hạt cần nước, oxygen và nhiệt độ phù hợp để nảy mầm."],
          ["Hoa thường có vai trò chính nào trong đời sống thực vật?", "Sinh sản", ["Hấp thụ nước từ đất", "Hô hấp thay rễ", "Hút muối khoáng"], "Cơ quan thực vật", "Hoa là cơ quan sinh sản của nhiều loài thực vật có hoa."]
        ],
        [
          ["Nguyên liệu cây thường sử dụng trong quang hợp là gì?", "Nước và carbon dioxide", ["Oxygen và đường", "Nitrogen và muối ăn", "Protein và oxygen"], "Quang hợp", "Cây dùng nước và carbon dioxide để tạo chất hữu cơ khi có ánh sáng."],
          ["Quang hợp giải phóng khí nào ra môi trường?", "Oxygen", ["Carbon dioxide", "Nitrogen", "Hydrogen"], "Quang hợp", "Oxygen được giải phóng trong quá trình quang hợp."],
          ["Quá trình nào giúp cơ thể giải phóng năng lượng từ chất dinh dưỡng?", "Hô hấp tế bào", ["Quang hợp", "Thoát hơi nước", "Thụ phấn"], "Hô hấp", "Hô hấp tế bào phân giải chất hữu cơ và giải phóng năng lượng."],
          ["Cây xanh quang hợp mạnh khi có điều kiện nào?", "Có ánh sáng phù hợp", ["Hoàn toàn không có ánh sáng", "Không có nước", "Không có carbon dioxide"], "Quang hợp", "Ánh sáng là nguồn năng lượng cho quá trình quang hợp."],
          ["Ban ngày, lá cây trao đổi khí carbon dioxide chủ yếu để làm gì?", "Quang hợp", ["Tạo đất", "Hấp thụ muối khoáng", "Thụ phấn"], "Quang hợp", "Carbon dioxide là nguyên liệu của quá trình quang hợp."],
          ["Quá trình thoát hơi nước ở cây diễn ra chủ yếu qua bộ phận nào?", "Lá", ["Rễ", "Hạt", "Hoa"], "Trao đổi chất ở thực vật", "Phần lớn nước thoát ra khỏi cây qua khí khổng ở lá."],
          ["Khí nào cần cho hô hấp của phần lớn sinh vật?", "Oxygen", ["Helium", "Hydrogen", "Neon"], "Hô hấp", "Phần lớn sinh vật sử dụng oxygen trong hô hấp hiếu khí."]
        ],
        [
          ["Trong chuỗi cỏ → thỏ → cáo, sinh vật sản xuất là gì?", "Cỏ", ["Thỏ", "Cáo", "Nấm"], "Sinh thái và chuỗi thức ăn", "Cỏ tự tạo chất hữu cơ nên là sinh vật sản xuất."],
          ["Trong chuỗi lúa → chuột → rắn, sinh vật tiêu thụ bậc đầu là gì?", "Chuột", ["Lúa", "Rắn", "Nấm phân hủy"], "Sinh thái và chuỗi thức ăn", "Chuột ăn lúa nên là sinh vật tiêu thụ bậc đầu."],
          ["Sinh vật nào thường phân giải xác sinh vật?", "Nấm và vi khuẩn", ["Cỏ và cây lúa", "Thỏ và hươu", "Đại bàng"], "Sinh thái", "Nấm và vi khuẩn phân giải chất hữu cơ từ xác sinh vật."],
          ["Nơi sống cùng các sinh vật và điều kiện môi trường tạo thành gì?", "Hệ sinh thái", ["Tế bào", "Mô", "Cơ quan"], "Sinh thái", "Hệ sinh thái gồm quần xã sinh vật và môi trường sống của chúng."],
          ["Nếu số lượng cây cỏ giảm mạnh, loài nào có thể bị ảnh hưởng trực tiếp trong chuỗi cỏ → thỏ → cáo?", "Thỏ", ["Cỏ", "Đá", "Ánh sáng"], "Sinh thái và chuỗi thức ăn", "Thỏ ăn cỏ nên nguồn thức ăn của thỏ giảm."],
          ["Sinh vật tự tạo chất hữu cơ thường được gọi là gì?", "Sinh vật sản xuất", ["Sinh vật tiêu thụ", "Sinh vật kí sinh", "Sinh vật phân giải"], "Sinh thái", "Sinh vật sản xuất, như cây xanh, tự tổng hợp chất hữu cơ."],
          ["Mũi tên trong chuỗi thức ăn thường chỉ chiều nào?", "Chiều truyền năng lượng", ["Chiều gió", "Chiều sinh vật di chuyển", "Chiều nước chảy"], "Sinh thái và chuỗi thức ăn", "Mũi tên chỉ chiều truyền vật chất và năng lượng từ thức ăn đến sinh vật ăn."]
        ],
        [
          ["Thông tin di truyền trong tế bào chủ yếu được lưu giữ ở đâu?", "DNA", ["Tinh bột", "Nước", "Chất béo"], "Di truyền", "DNA mang thông tin di truyền của cơ thể."],
          ["Ở phép lai Aa × Aa, xác suất kiểu gene aa là bao nhiêu?", "1/4", ["1/2", "3/4", "1"], "Di truyền Mendel", "Sơ đồ lai cho các kiểu gene AA, Aa, Aa, aa; aa chiếm 1/4."],
          ["Trong phép lai Aa × Aa, tỉ lệ kiểu gene thường gặp là gì?", "1 AA : 2 Aa : 1 aa", ["3 AA : 1 aa", "1 Aa : 1 aa", "2 AA : 2 aa"], "Di truyền Mendel", "Các tổ hợp là AA, Aa, Aa và aa."],
          ["Một gene là gì?", "Một đoạn DNA mang thông tin di truyền", ["Một loại tế bào máu", "Một cơ quan", "Một loại vitamin"], "Di truyền", "Gene là một đoạn DNA có chức năng mang thông tin di truyền."],
          ["Kiểu hình là gì?", "Đặc điểm biểu hiện của cơ thể", ["Chỉ là một phân tử DNA", "Một loại tế bào", "Một cơ quan sinh sản"], "Di truyền", "Kiểu hình là các đặc điểm quan sát được, hình thành do gene và môi trường."],
          ["Cặp allele của một gene thường phân li về các giao tử như thế nào?", "Mỗi giao tử nhận một allele", ["Mỗi giao tử luôn nhận cả hai allele", "Không allele nào vào giao tử", "Chỉ nhận allele trội"], "Di truyền Mendel", "Khi hình thành giao tử, hai allele phân li để mỗi giao tử nhận một allele."],
          ["Nhiễm sắc thể thường chứa phân tử nào mang gene?", "DNA", ["Tinh bột", "Cellulose", "Nước"], "Di truyền", "Nhiễm sắc thể chứa DNA, trên đó có các gene."]
        ]
      ]
    }[phanMon];
  
    if (!duLieu) return [];
    return duLieu.flatMap((nhom, nhomIndex) =>
      nhom.map(([question, correct, distractors, topic, explanation], cauIndex) =>
        taoCauTracNghiem(question, correct, distractors, topic, explanation, {
          challenge: (nhomIndex * 7 + cauIndex) % (khoi === "9" ? 4 : 5) === (khoi === "9" ? 3 : 4)
        })
      )
    );
  }
  
  function moRongThuThachKHTN(khoi, phanMon) {
    const questions = [];
  
    for (let index = 0; index < 16; index += 1) {
      const variant = index;
      let question;
      let answer;
      let wrong;
      let topic;
      let explanation;
  
      if (phanMon === "ly" && khoi === "6") {
        const density = 3 + variant;
        const initialVolume = 20 + variant * 5;
        const finalVolume = initialVolume + 10 + variant * 5;
        const mass = density * (finalVolume - initialVolume);
        question = `Thả một vật có khối lượng $${mass}$ g vào bình chia độ. Mực nước tăng từ $${initialVolume}$ cm³ lên $${finalVolume}$ cm³. Khối lượng riêng của vật là bao nhiêu?`;
        answer = `$${density}\\,\\text{g/cm}^3$`;
        wrong = [`$${mass}\\,\\text{g/cm}^3$`, `$${mass / finalVolume}\\,\\text{g/cm}^3$`, `$${finalVolume - initialVolume}\\,\\text{g/cm}^3$`];
        topic = "Thí nghiệm đo khối lượng riêng";
        explanation = `Thể tích vật là $${finalVolume}-${initialVolume}=${finalVolume - initialVolume}$ cm³. Khối lượng riêng bằng $${mass}:${finalVolume - initialVolume}=${density}\\,\\text{g/cm}^3$.`;
      } else if (phanMon === "ly" && khoi === "7") {
        const distanceFirst = 100 + variant * 20;
        const timeFirst = 20;
        const distanceSecond = 210 + variant * 30;
        const timeSecond = 30;
        const averageSpeed = Math.round((distanceFirst + distanceSecond) / (timeFirst + timeSecond) * 100) / 100;
        question = `Một bạn đi $${distanceFirst}$ m trong $${timeFirst}$ s, rồi đi tiếp $${distanceSecond}$ m trong $${timeSecond}$ s. Tốc độ trung bình của cả hành trình là bao nhiêu?`;
        answer = `$${averageSpeed}\\,\\text{m/s}$`;
        wrong = [`$${(distanceFirst / timeFirst + distanceSecond / timeSecond) / 2}\\,\\text{m/s}$`, `$${distanceFirst + distanceSecond}\\,\\text{m/s}$`, `$${(timeFirst + timeSecond) / (distanceFirst + distanceSecond)}\\,\\text{m/s}$`];
        topic = "Tốc độ trung bình nhiều chặng";
        explanation = `Tốc độ trung bình bằng tổng quãng đường chia tổng thời gian: $(${distanceFirst}+${distanceSecond}):(${timeFirst}+${timeSecond})=${averageSpeed}\\,\\text{m/s}$.`;
      } else if (phanMon === "ly" && khoi === "8") {
        const force = 120 + variant * 40;
        const areaCm2 = 20 + variant * 10;
        const pressure = Math.round(force / (areaCm2 / 10000) * 100) / 100;
        question = `Một vật tác dụng lực $${force}$ N lên mặt bàn có diện tích tiếp xúc $${areaCm2}$ cm². Áp suất tác dụng lên bàn bằng bao nhiêu Pa?`;
        answer = `$${pressure}$ Pa`;
        wrong = [`$${force / areaCm2}$ Pa`, `$${pressure / 10}$ Pa`, `$${pressure / 100}$ Pa`];
        topic = "Áp suất và đổi đơn vị";
        explanation = `Đổi diện tích: $${areaCm2}$ cm² = $${areaCm2 / 10000}$ m². Vậy $p=F/S=${force}:${areaCm2 / 10000}=${pressure}$ Pa.`;
      } else if (phanMon === "ly") {
        const resistanceOne = 2 + variant;
        const resistanceTwo = 3 + variant;
        const current = 2 + variant;
        const voltage = (resistanceOne + resistanceTwo) * current;
        question = `Hai điện trở $${resistanceOne}\\,\\Omega$ và $${resistanceTwo}\\,\\Omega$ mắc nối tiếp vào nguồn $${voltage}$ V. Cường độ dòng điện trong mạch bằng bao nhiêu?`;
        answer = `$${current}\\,\\text{A}$`;
        wrong = [`$${current - 1}\\,\\text{A}$`, `$${current + 1}\\,\\text{A}$`, `$${current + 2}\\,\\text{A}$`];
        topic = "Mạch điện nối tiếp";
        explanation = `Điện trở tương đương là $${resistanceOne}+${resistanceTwo}=${resistanceOne + resistanceTwo}\\,\\Omega$. Theo định luật Ohm, $I=U/R=${voltage}:${resistanceOne + resistanceTwo}=${current}$ A.`;
      } else if (phanMon === "hoa" && khoi === "6") {
        const totalMass = 80 + variant * 20;
        const saltMass = 12 + variant * 3;
        const waterMass = totalMass - saltMass;
        question = `Một hỗn hợp nước muối có khối lượng $${totalMass}$ g, trong đó có $${saltMass}$ g muối. Khối lượng nước trong hỗn hợp là bao nhiêu?`;
        answer = `$${waterMass}$ g`;
        wrong = [`$${totalMass + saltMass}$ g`, `$${saltMass}$ g`, `$${totalMass / saltMass}$ g`];
        topic = "Tách chất và hỗn hợp";
        explanation = `Khối lượng nước bằng khối lượng hỗn hợp trừ khối lượng muối: $${totalMass}-${saltMass}=${waterMass}$ g.`;
      } else if (phanMon === "hoa" && khoi === "7") {
        const solutionMass = 200 + variant * 100;
        const concentration = 10 + variant * 2;
        const soluteMass = solutionMass * concentration / 100;
        question = `Hòa tan $${soluteMass}$ g muối vào nước để thu được $${solutionMass}$ g dung dịch. Nồng độ phần trăm của dung dịch là bao nhiêu?`;
        answer = `$${concentration}\\%$`;
        wrong = [`$${concentration + 5}\\%$`, `$${concentration - 5}\\%$`, `$${100 - concentration}\\%$`];
        topic = "Nồng độ phần trăm";
        explanation = `$C\\% = \\frac{m_{chất tan}}{m_{dung dịch}}\\times100\\%=\\frac{${soluteMass}}{${solutionMass}}\\times100\\%=${concentration}\\%$.`;
      } else if (phanMon === "hoa" && khoi === "8") {
        const reactantOne = 12 + variant * 4;
        const reactantTwo = 8 + variant * 3;
        const productKnown = 15 + variant * 5;
        const productUnknown = reactantOne + reactantTwo - productKnown;
        question = `Phản ứng có tổng khối lượng chất tham gia là $${reactantOne + reactantTwo}$ g. Nếu một sản phẩm có khối lượng $${productKnown}$ g, sản phẩm còn lại có khối lượng bao nhiêu?`;
        answer = `$${productUnknown}$ g`;
        wrong = [`$${reactantOne + reactantTwo + productKnown}$ g`, `$${productKnown}$ g`, `$${reactantOne + reactantTwo - productKnown - 1}$ g`];
        topic = "Định luật bảo toàn khối lượng";
        explanation = `Theo định luật bảo toàn khối lượng, sản phẩm còn lại có khối lượng $${reactantOne + reactantTwo}-${productKnown}=${productUnknown}$ g.`;
      } else if (phanMon === "hoa") {
        const solutionMass = 250 + variant * 50;
        const concentration = 8 + variant * 4;
        const soluteMass = solutionMass * concentration / 100;
        question = `Cần bao nhiêu gam chất tan để pha $${solutionMass}$ g dung dịch nồng độ $${concentration}\\%$?`;
        answer = `$${soluteMass}$ g`;
        wrong = [`$${solutionMass - soluteMass}$ g`, `$${solutionMass / concentration}$ g`, `$${soluteMass + concentration}$ g`];
        topic = "Pha chế dung dịch";
        explanation = `Khối lượng chất tan là $m=(${concentration}\\times${solutionMass}):100=${soluteMass}$ g.`;
      } else if (phanMon === "sinh" && khoi === "6") {
        const energy = 1000 + variant * 500;
        const passedEnergy = energy / 10;
        question = `Trong một chuỗi thức ăn, sinh vật sản xuất tích lũy $${energy}$ đơn vị năng lượng. Nếu bậc tiêu thụ kế tiếp nhận khoảng 10%, năng lượng truyền lên bậc đó là bao nhiêu?`;
        answer = `$${passedEnergy}$ đơn vị`;
        wrong = [`$${energy - passedEnergy}$ đơn vị`, `$${energy / 2}$ đơn vị`, `$${energy * 10}$ đơn vị`];
        topic = "Dòng năng lượng trong chuỗi thức ăn";
        explanation = `Năng lượng truyền lên bậc kế tiếp khoảng $${energy}\\times10\\%=${passedEnergy}$ đơn vị.`;
      } else if (phanMon === "sinh" && khoi === "7") {
        const experiment = [
          ["cây được chiếu sáng", "cây đặt trong tối", "cây được chiếu sáng"],
          ["cây được tưới đủ nước", "cây không được tưới", "cây không được tưới"],
          ["lá có phủ vaseline", "lá không phủ vaseline", "lá có phủ vaseline"],
          ["cây có đủ carbon dioxide", "cây bị hạn chế carbon dioxide", "cây bị hạn chế carbon dioxide"]
        ][variant % 4];
        question = `Trong thí nghiệm số ${variant + 1}, để kiểm tra ảnh hưởng của một yếu tố đến quang hợp, nhóm học sinh so sánh ${experiment[0]} với ${experiment[1]}. Nhóm cần giữ những điều kiện khác như thế nào?`;
        answer = "Giữ các điều kiện khác giống nhau";
        wrong = ["Thay đổi đồng thời mọi điều kiện", "Không cần ghi nhận điều kiện ban đầu", "Chỉ đo chiều cao cây một lần"];
        topic = "Thiết kế thí nghiệm sinh học";
        explanation = "Muốn xác định ảnh hưởng của một yếu tố, cần giữ các yếu tố còn lại không đổi để phép so sánh công bằng.";
      } else if (phanMon === "sinh" && khoi === "8") {
        const heartRate = 72 + variant * 8;
        const beats = heartRate * 5;
        question = `Nhịp tim lúc nghỉ của một bạn là $${heartRate}$ lần/phút. Trong 5 phút, tim đập khoảng bao nhiêu lần nếu nhịp tim giữ nguyên?`;
        answer = `$${beats}$ lần`;
        wrong = [`$${heartRate + 5}$ lần`, `$${heartRate / 5}$ lần`, `$${beats + 5}$ lần`];
        topic = "Tuần hoàn và xử lý số liệu";
        explanation = `Trong 5 phút, tim đập khoảng $${heartRate}\\times5=${beats}$ lần.`;
      } else {
        const allele = String.fromCharCode(65 + variant);
        const genotypeDominant = `${allele}${allele.toLowerCase()}`;
        const recessiveGenotype = `${allele.toLowerCase()}${allele.toLowerCase()}`;
        question = `Ở một phép lai một cặp tính trạng, alen trội là $${allele}$. Phép lai $${genotypeDominant}\\times${recessiveGenotype}$ tạo đời con có tỉ lệ kiểu hình trội bao nhiêu?`;
        answer = "$50\\%$";
        wrong = ["$25\\%$", "$75\\%$", "$100\\%$"];
        topic = "Di truyền một cặp tính trạng";
        explanation = `Phép lai dị hợp $${genotypeDominant}\\times${recessiveGenotype}$ cho một nửa số con nhận alen trội, nên tỉ lệ kiểu hình trội là 50%.`;
      }
  
      questions.push({
        ...taoCauTracNghiem(question, answer, wrong, topic, explanation, { challenge: true }),
        phanMon
      });
    }
  
    return questions;
  }
  
  function moRongThuThachTiengAnh(khoi, skill) {
    const questions = [];
    const gradeQuestions = {
      "6": [
        ["Look! The children ___ in the school yard.", "are playing", ["play", "played", "plays"], "Hiện tại tiếp diễn", "Look! cho biết hành động đang diễn ra; dùng are + V-ing."],
        ["There isn't ___ milk left, but there are ___ apples.", "much / some", ["many / any", "some / much", "a few / any"], "Lượng từ", "Milk là danh từ không đếm được; câu khẳng định dùng some với apples."],
        ["We ___ our grandparents last weekend.", "visited", ["visit", "will visit", "are visiting"], "Quá khứ đơn", "Last weekend là dấu hiệu của quá khứ đơn."],
        ["This exercise is ___ than the one we did yesterday.", "more difficult", ["difficultest", "most difficult", "the more difficult"], "So sánh hơn", "Tính từ dài difficult dùng more difficult trong so sánh hơn."]
      ],
      "7": [
        ["I ___ dinner when the phone rang.", "was having", ["have", "am having", "had"], "Quá khứ tiếp diễn", "Hành động đang diễn ra bị một hành động khác xen vào: was/were + V-ing."],
        ["You ___ bring your library book back by Friday.", "should", ["shouldn't to", "mustn't to", "would"], "Động từ khuyết thiếu", "Should + động từ nguyên mẫu dùng để đưa ra lời khuyên."],
        ["If we leave now, we ___ the early bus.", "will catch", ["caught", "would catch", "catching"], "Câu điều kiện loại 1", "Mệnh đề if dùng hiện tại đơn, mệnh đề chính dùng will + động từ nguyên mẫu."],
        ["There are ___ students in the hall today than yesterday.", "fewer", ["less", "little", "few"], "So sánh lượng từ", "Students là danh từ đếm được số nhiều nên dùng fewer."]
      ],
      "8": [
        ["She ___ this book twice, so she knows the ending.", "has read", ["read", "is reading", "was read"], "Hiện tại hoàn thành", "Trải nghiệm có liên hệ hiện tại dùng has/have + quá khứ phân từ."],
        ["The old station ___ into a community library last year.", "was turned", ["turned", "is turning", "has turn"], "Câu bị động quá khứ", "Câu bị động quá khứ đơn có dạng was/were + quá khứ phân từ."],
        ["The students ___ have finished the project can present first.", "who", ["where", "which", "whose"], "Mệnh đề quan hệ", "Who thay cho người và làm chủ ngữ trong mệnh đề quan hệ."],
        ["If Mai ___ harder, she will improve her results.", "studies", ["will study", "studied", "would study"], "Câu điều kiện loại 1", "Sau if trong câu điều kiện loại 1 dùng hiện tại đơn."]
      ],
      "9": [
        ["If I ___ in your position, I would talk to the teacher.", "were", ["am", "will be", "would be"], "Câu điều kiện loại 2", "Câu điều kiện loại 2 dùng If + quá khứ đơn, would + động từ nguyên mẫu."],
        ["Nam said, “I am tired.” → Nam said that he ___ tired.", "was", ["is", "will be", "has been"], "Câu tường thuật", "Khi tường thuật lời nói ở quá khứ, am thường lùi thì thành was."],
        ["The final results ___ on the school website tomorrow.", "will be posted", ["will post", "are posting", "posted"], "Câu bị động tương lai", "Tương lai đơn bị động có dạng will be + quá khứ phân từ."],
        ["Although it was raining, the team ___ the match.", "continued", ["continue", "continuing", "was continued"], "Liên từ tương phản", "Although nối hai ý tương phản; mệnh đề chính vẫn cần động từ chia thì."]
      ]
    };
    const rows = gradeQuestions[khoi];
  
    if (skill === "doc") {
      rows.forEach(([question, correct, wrong, topic, explanation]) => {
        questions.push(taoCauTracNghiem(question, correct, wrong, topic, explanation, { skill, challenge: true }));
      });
    } else if (skill === "nghe") {
      const audioQuestions = [
        ["What will Mia do first after school?", "She will return a library book.", ["She will meet her cousin.", "She will buy a notebook.", "She will go to the sports centre."], "Mia has basketball practice at four, so she will return her library book on the way there. Her cousin is meeting her at the centre later."],
        ["Why was Tom late for the meeting?", "His bus was delayed by roadworks.", ["He forgot the meeting time.", "He had to help a neighbour.", "He went to the wrong building."], "Tom left home early, but the bus stopped for roadworks. He called the group as soon as he realized he would be late."],
        ["What does Anna decide to borrow?", "A science magazine.", ["A history book.", "A dictionary.", "A map of the city."], "Anna came to the library for a history book, but it was already checked out. She chose a science magazine to use for her project instead."],
        ["What should students bring on the trip?", "A reusable water bottle.", ["A packed lunch.", "A camera.", "A printed map."], "Lunch and transport are provided for the trip. Students should bring a reusable water bottle and wear comfortable shoes."]
      ];
      audioQuestions.forEach(([question, correct, wrong, listenText], index) => {
        questions.push(taoCauTracNghiem(
          question, correct, wrong, ["Nghe hiểu ý chính", "Nghe suy luận", "Nghe thông tin chi tiết", "Nghe thông báo"][index],
          `Nghe toàn bộ thông tin để phân biệt việc dự định ban đầu với quyết định hoặc lý do cuối cùng.`,
          { skill, listenText, challenge: true }
        ));
      });
    } else {
      const speakingSamples = {
        "6": [
          "Although it was raining, we walked to the library after school.",
          "My brother usually finishes his homework before he plays football.",
          "The blue bag is heavier than the green one, but it is cheaper.",
          "We visited our grandparents and helped them in the garden last Sunday."
        ],
        "7": [
          "While I was reading, my sister was preparing dinner in the kitchen.",
          "If we leave early tomorrow, we will have time to visit the science museum.",
          "You should bring a reusable bottle because the weather may be hot.",
          "The students who joined the team practised together after school."
        ],
        "8": [
          "Although it was raining, we continued walking because the museum was nearby.",
          "She has already finished the project that her science teacher assigned.",
          "If the weather is clear tomorrow, our class will visit the old village.",
          "The community library was opened after the railway station closed."
        ],
        "9": [
          "If I had more time this weekend, I would help my brother with his science project.",
          "Nam said that he had already sent the report to his teacher.",
          "The book that our teacher recommended has become one of my favourite stories.",
          "By the time we arrived at the station, the train had left."
        ]
      }[khoi];
      speakingSamples.forEach((speaking, index) => {
        questions.push({
          question: "Nghe câu mẫu rồi đọc lại chính xác, chú ý nối âm và nhịp câu:",
          options: [speaking, "Try again.", "Speak clearly.", "Well done."],
          answer: 0,
          topic: ["Câu phức và nhịp điệu", "Câu điều kiện", "Mệnh đề quan hệ", "Quá khứ hoàn thành"][index],
          skill,
          speaking,
          explanation: "Đọc trọn câu, chú ý trọng âm từ và ngắt nhịp ở mệnh đề phụ.",
          challenge: true
        });
      });
    }
  
    return questions;
  }
  
  function moRongTiengAnh(skill) {
    const questions = [];
    const names = ["Mia", "Tom", "Anna", "Ben", "Lily", "Jack", "Emma"];
    if (skill === "doc") {
      const subjects = ["My brother", "Our teacher", "Lily", "The students", "My cousin", "Their coach", "Anna"];
      const verbs = [
        ["walk", "walks"], ["study", "studies"], ["watch", "watches"], ["carry", "carries"],
        ["play", "plays"], ["read", "reads"], ["help", "helps"]
      ];
      const adjectives = [["small", "smaller"], ["fast", "faster"], ["quiet", "quieter"], ["bright", "brighter"], ["kind", "kinder"], ["tall", "taller"], ["cold", "colder"]];
      const places = ["the library", "the school garden", "the sports hall", "the museum", "the music room", "the bookshop", "the station"];
      for (let index = 0; index < 35; index += 1) {
        const group = Math.floor(index / 7);
        const variant = index % 7;
        let question;
        let correct;
        let wrong;
        let topic;
        let explanation;
        if (group === 0) {
          const [base, thirdPerson] = verbs[variant];
          const subject = subjects[variant];
          const plural = variant === 3;
          correct = plural ? base : thirdPerson;
          question = `Chọn dạng đúng: ${subject} ___ to school every day.`;
          wrong = [plural ? thirdPerson : base, `${base}ing`, `${base}ed`];
          topic = "Hiện tại đơn";
          explanation = plural
            ? "The students là chủ ngữ số nhiều nên dùng động từ nguyên mẫu."
            : "Chủ ngữ ngôi thứ ba số ít ở hiện tại đơn nên động từ thêm -s/-es.";
        } else if (group === 1) {
          const subject = names[variant];
          const place = places[variant];
          correct = "visited";
          question = `${subject} ___ ${place} last Sunday.`;
          wrong = ["visit", "visits", "visiting"];
          topic = "Quá khứ đơn";
          explanation = "Last Sunday chỉ thời điểm quá khứ nên dùng động từ quá khứ visited.";
        } else if (group === 2) {
          const [base, comparative] = adjectives[variant];
          correct = comparative;
          question = `A bike is ___ than a car in a traffic jam. (${base})`;
          wrong = [base, `the ${comparative}`, `more ${base}`];
          topic = "So sánh hơn";
          explanation = `So sánh hơn của tính từ ngắn ${base} là ${comparative}.`;
        } else if (group === 3) {
          const name = names[variant];
          correct = "will visit";
          question = `${name} ___ her grandparents next weekend.`;
          wrong = ["visits", "visited", "is visit"];
          topic = "Tương lai đơn";
          explanation = "Next weekend nói về tương lai; dùng will + động từ nguyên mẫu.";
        } else {
          const times = ["7:00", "8:15", "9:30", "10:45", "1:00", "2:15", "4:30"];
          correct = "at";
          question = `Our English lesson starts ___ ${times[variant]}.`;
          wrong = ["in", "on", "for"];
          topic = "Giới từ thời gian";
          explanation = "Dùng at trước giờ cụ thể.";
        }
        questions.push(taoCauTracNghiem(question, correct, wrong, topic, explanation, {
          skill,
          challenge: index % 5 === 4
        }));
      }
    } else if (skill === "nghe") {
      const destinations = ["the library", "the museum", "the sports centre", "the city park", "the bookshop"];
      const companions = ["her cousin", "his sister", "their classmates", "her father", "his best friend", "their teacher", "his brother"];
      for (let index = 0; index < 35; index += 1) {
        const name = names[index % names.length];
        const group = Math.floor(index / names.length);
        const destination = destinations[index % destinations.length];
        const companion = companions[(index * 2) % companions.length];
        const times = ["8:15", "9:30", "10:00", "11:20", "1:45", "2:30", "4:10"];
        const items = ["a notebook", "a water bottle", "a camera", "a bus card", "a library book", "an umbrella", "a map"];
        const reasons = [
          "to find information for a science project",
          "to return a borrowed book",
          "to practise for a school performance",
          "to meet a group for a class project",
          "to choose a present for a friend",
          "to take photos for the school noticeboard",
          "to ask about a weekend activity"
        ];
        const values = [
          { answer: destination, distractors: destinations.filter((place) => place !== destination), topic: "Nghe hiểu địa điểm", question: `Nghe và chọn nơi ${name} sẽ đến vào sáng thứ Bảy.`, detail: `will visit ${destination} with ${companion}` },
          { answer: companion, distractors: companions.filter((person) => person !== companion), topic: "Nghe hiểu người đi cùng", question: `Nghe và chọn người sẽ đi cùng ${name} vào thứ Bảy.`, detail: `will go with ${companion} to ${destination}` },
          { answer: times[index % times.length], distractors: times.filter((time) => time !== times[index % times.length]), topic: "Nghe hiểu thời gian", question: `Nghe và chọn giờ ${name} hẹn gặp nhóm ở ${destination}.`, detail: `will meet the group at ${times[index % times.length]} at ${destination}` },
          { answer: items[index % items.length], distractors: items.filter((item) => item !== items[index % items.length]), topic: "Nghe hiểu vật dụng", question: `Nghe và chọn vật ${name} cần mang theo khi đến ${destination}.`, detail: `needs to bring ${items[index % items.length]} to ${destination}` },
          { answer: reasons[index % reasons.length], distractors: reasons.filter((reason) => reason !== reasons[index % reasons.length]), topic: "Nghe hiểu mục đích", question: `Nghe và chọn lý do ${name} đến ${destination}.`, detail: `is going to ${destination} ${reasons[index % reasons.length]}` }
        ][group];
        const listenText = `On Saturday, ${name} ${values.detail}.`;
        questions.push(taoCauTracNghiem(values.question, values.answer, values.distractors.slice(0, 3), values.topic, `Bài nghe cho biết ${name} ${values.detail}.`, {
          skill,
          listenText,
          challenge: index % 5 === 4
        }));
      }
    } else {
      const activities = ["playing badminton", "reading a story", "practising the piano", "visiting the museum", "helping my family", "learning English", "riding a bicycle"];
      const times = ["after school", "on Saturday", "in the evening", "with my friends", "every weekend"];
      for (let index = 0; index < 35; index += 1) {
        const activity = activities[index % activities.length];
        const time = times[Math.floor(index / activities.length) % times.length];
        const speaking = `I enjoy ${activity} ${time}.`;
        questions.push({
          question: `Luyện đọc thành tiếng: “${speaking}”`,
          options: [speaking, "Try again.", "Speak clearly.", "Well done."],
          answer: 0,
          topic: "Luyện nói câu hoàn chỉnh",
          skill,
          speaking,
          explanation: "Đọc lại câu mẫu cho rõ để cải thiện độ chính xác.",
          challenge: index % 5 === 4
        });
      }
    }
    return questions;
  }
  
  const questionBankAdditions = {
    "6": {
      toan: [
        ["Tìm số tự nhiên nhỏ nhất lớn hơn 1 chia hết cho cả 8 và 12.", "24", ["12", "16", "48"], "Bội chung nhỏ nhất", "BCNN(8,12)=24."],
        ["Tính 3/5 của 40.", "24", ["8", "15", "25"], "Phân số", "3/5 của 40 bằng 40×3/5=24."],
        ["Một hình chữ nhật có chu vi 30 cm, chiều dài 9 cm. Chiều rộng là bao nhiêu?", "6 cm", ["3 cm", "12 cm", "21 cm"], "Hình chữ nhật", "Nửa chu vi là 15 cm; chiều rộng bằng 15−9=6 cm."],
        ["Tính −7 + 12.", "5", ["−19", "−5", "19"], "Số nguyên", "Hai số trái dấu: lấy 12−7=5 và giữ dấu của số có giá trị tuyệt đối lớn hơn."],
        ["Tính 2/3 − 1/6.", "1/2", ["1/3", "1/6", "5/6"], "Phân số", "Quy đồng 2/3=4/6; 4/6−1/6=3/6=1/2."],
        ["Một hình vuông có cạnh 7 cm. Diện tích hình vuông là bao nhiêu?", "49 cm²", ["28 cm²", "14 cm²", "56 cm²"], "Diện tích hình vuông", "Diện tích hình vuông bằng cạnh nhân cạnh: 7×7=49 cm²."],
        ["Tìm x biết x + 18 = 43.", "25", ["21", "35", "61"], "Tìm thành phần chưa biết", "x=43−18=25."],
        ["Tỉ số của 15 phút và 1 giờ là bao nhiêu?", "1/4", ["1/3", "1/5", "4"], "Tỉ số", "Đổi 1 giờ=60 phút; 15/60=1/4."]
      ],
      khtn: [
        ["Một cốc nước đá để ngoài phòng xuất hiện giọt nước ở mặt ngoài. Hơi nước trong không khí đã chuyển thể theo cách nào?", "Ngưng tụ", ["Bay hơi", "Nóng chảy", "Đông đặc"], "Sự chuyển thể", "Hơi nước gặp bề mặt lạnh chuyển từ thể khí sang thể lỏng."],
        ["Một vật chìm hoàn toàn làm mực nước trong bình tăng từ 120 mL lên 158 mL. Thể tích vật là bao nhiêu?", "38 cm³", ["120 cm³", "158 cm³", "278 cm³"], "Đo thể tích vật rắn", "Thể tích vật bằng thể tích nước dâng: 158−120=38 mL=38 cm³."],
        ["Trong chuỗi thức ăn lúa → chuột → rắn, sinh vật tiêu thụ bậc một là sinh vật nào?", "Chuột", ["Lúa", "Rắn", "Nấm"], "Chuỗi thức ăn", "Chuột ăn sinh vật sản xuất là lúa nên là sinh vật tiêu thụ bậc một."],
        ["Dùng cân có giới hạn đo 500 g để cân một túi bột 700 g có phù hợp không?", "Không, khối lượng vật vượt giới hạn đo của cân", ["Có, vì cân luôn đo được mọi khối lượng", "Có, chỉ cần đặt túi lên nhiều lần", "Không, vì cân chỉ đo thể tích"], "Đo khối lượng", "Cần chọn cân có giới hạn đo lớn hơn khối lượng dự kiến của vật."],
        ["Muốn tách mạt sắt lẫn trong cát, dụng cụ nào phù hợp nhất?", "Nam châm", ["Giấy lọc", "Nhiệt kế", "Ống đong"], "Tách chất khỏi hỗn hợp", "Mạt sắt bị nam châm hút, còn cát không bị hút."],
        ["Bộ phận nào của tế bào kiểm soát việc trao đổi chất giữa tế bào và môi trường?", "Màng tế bào", ["Thành tế bào", "Nhân", "Không bào"], "Cấu tạo tế bào", "Màng tế bào bao bọc và tham gia kiểm soát trao đổi chất."],
        ["Một sinh vật đơn bào thực hiện các hoạt động sống chủ yếu bằng cách nào?", "Một tế bào đảm nhiệm các hoạt động sống", ["Nhiều hệ cơ quan phối hợp", "Chỉ nhờ mô dẫn", "Không cần trao đổi chất"], "Cơ thể đơn bào", "Cơ thể đơn bào chỉ gồm một tế bào, tế bào đó thực hiện các hoạt động sống."],
        ["Trong chuỗi cỏ → thỏ → cáo, mũi tên biểu thị điều gì?", "Chiều truyền vật chất và năng lượng từ thức ăn sang sinh vật ăn nó", ["Chiều di chuyển của gió", "Sinh vật đứng trước ăn sinh vật đứng sau", "Chiều giảm kích thước cơ thể"], "Chuỗi thức ăn", "Mũi tên đi từ sinh vật bị ăn đến sinh vật tiêu thụ."]
      ],
      anh: [
        ["There ___ a science club at our school.", "is", ["are", "am", "be"], "There is / There are", "A science club là danh từ số ít nên dùng there is.", { skill: "doc" }],
        ["Choose the correct question: ___ do you have English? — On Tuesday.", "When", ["Who", "Which", "How many"], "Wh-questions", "When hỏi về thời gian.", { skill: "doc" }],
        ["Listen: What time does the school library close?", "At five o'clock.", ["On the second floor.", "It is very quiet.", "With my classmates."], "Nghe hiểu thời gian", "The librarian says the library closes at five o'clock.", { skill: "nghe", listenText: "The school library is open until five o'clock on weekdays. It closes earlier on Saturday." }],
        ["Listen: What should Mai bring for the class picnic?", "A reusable water bottle.", ["A computer mouse.", "A history textbook.", "A pair of boots for snow."], "Nghe hiểu chi tiết", "Mai is asked to bring a reusable water bottle for the picnic.", { skill: "nghe", listenText: "Mai, please bring a reusable water bottle for our class picnic. The school will provide the food." }],
        ["Say in English: “Tôi thường giúp em gái làm bài tập.”", "I often help my younger sister with her homework.", ["I often helps my younger sister with her homework.", "I am often help my younger sister with homework.", "I often helping my younger sister with her homework."], "Nói về thói quen", "Dùng hiện tại đơn với chủ ngữ I; help đi với tân ngữ và with.", { skill: "noi", speaking: "I often help my younger sister with her homework." }],
        ["Say in English: “Chúng tôi đang chuẩn bị cho buổi biểu diễn.”", "We are preparing for the show.", ["We preparing for the show.", "We is preparing for the show.", "We are prepare for the show."], "Hiện tại tiếp diễn", "Hiện tại tiếp diễn có dạng am/is/are + V-ing.", { skill: "noi", speaking: "We are preparing for the show." }],
        ["Choose the correct word: My sister ___ breakfast at seven every morning.", "has", ["have", "having", "is have"], "Hiện tại đơn", "My sister là chủ ngữ ngôi thứ ba số ít nên dùng has.", { skill: "doc" }],
        ["Listen: Which club does Peter want to join?", "The school chess club.", ["The swimming club.", "The music club.", "The cooking club."], "Nghe hiểu ý chính", "Peter says he wants to join the school chess club.", { skill: "nghe", listenText: "Peter: I enjoy solving puzzles. I want to join the school chess club this term." }],
        ["Say in English: “Thư viện ở cạnh phòng máy tính.”", "The library is next to the computer room.", ["The library are next to the computer room.", "The library next to is the computer room.", "The library is between the computer room."], "Giới từ chỉ vị trí", "The library là chủ ngữ số ít; next to diễn tả vị trí ở cạnh.", { skill: "noi", speaking: "The library is next to the computer room." }]
      ]
    },
    "7": {
      toan: [
        ["Hai góc kề bù có số đo lần lượt là 3x° và 2x°. Tìm x.", "36", ["30", "45", "60"], "Góc kề bù", "Hai góc kề bù có tổng 180° nên 5x=180 và x=36."],
        ["Một tam giác có hai cạnh dài 5 cm và 8 cm. Số nào sau đây có thể là độ dài cạnh thứ ba?", "6 cm", ["3 cm", "13 cm", "14 cm"], "Bất đẳng thức tam giác", "Cạnh thứ ba phải lớn hơn 8−5=3 và nhỏ hơn 8+5=13."],
        ["Một túi có 3 viên bi đỏ và 2 viên bi xanh. Lấy ngẫu nhiên một viên. Xác suất lấy được bi xanh là bao nhiêu?", "2/5", ["1/5", "3/5", "2/3"], "Xác suất", "Có 2 kết quả thuận lợi trong tổng số 5 viên bi đồng khả năng."],
        ["Tính (−3)².", "9", ["−9", "6", "−6"], "Lũy thừa số hữu tỉ", "(−3)²=(−3)×(−3)=9."],
        ["Cho y tỉ lệ thuận với x và y=18 khi x=6. Hệ số tỉ lệ là bao nhiêu?", "3", ["12", "24", "108"], "Đại lượng tỉ lệ thuận", "y=kx nên k=y/x=18/6=3."],
        ["Tam giác cân có góc ở đỉnh bằng 40°. Mỗi góc ở đáy bằng bao nhiêu?", "70°", ["40°", "80°", "140°"], "Tam giác cân", "Hai góc ở đáy bằng nhau và tổng ba góc là 180°; mỗi góc bằng (180−40)/2=70°."],
        ["Điểm A(−2; 5) nằm ở góc phần tư nào của mặt phẳng tọa độ?", "II", ["I", "III", "IV"], "Mặt phẳng tọa độ", "Hoành độ âm, tung độ dương nên điểm nằm ở góc phần tư II."],
        ["Tìm số trung bình cộng của 4, 7, 9 và 12.", "8", ["7", "8,5", "32"], "Số trung bình cộng", "(4+7+9+12)/4=32/4=8."],
        ["Trọng tâm chia một đường trung tuyến dài 18 cm thành hai đoạn theo tỉ số 2:1 tính từ đỉnh. Đoạn gần đỉnh dài bao nhiêu?", "12 cm", ["6 cm", "9 cm", "15 cm"], "Trọng tâm tam giác", "Đoạn gần đỉnh bằng 2/3 đường trung tuyến: 2/3×18=12 cm."]
      ],
      khtn: [
        ["Một bạn đi 360 m trong 60 s. Tốc độ trung bình của bạn là bao nhiêu?", "6 m/s", ["5 m/s", "60 m/s", "21 600 m/s"], "Tốc độ", "v=s/t=360/60=6 m/s."],
        ["Một vật đặt cách gương phẳng 18 cm. Khoảng cách từ ảnh đến vật là bao nhiêu?", "36 cm", ["18 cm", "9 cm", "54 cm"], "Ảnh qua gương phẳng", "Ảnh cách gương 18 cm ở phía sau gương; ảnh và vật cách nhau 18+18=36 cm."],
        ["Hai nguồn âm có cùng biên độ nhưng nguồn thứ nhất dao động nhanh hơn. Âm thứ nhất thường có đặc điểm nào?", "Cao hơn", ["To hơn", "Truyền xa hơn trong mọi môi trường", "Không truyền được"], "Độ cao của âm", "Tần số dao động lớn hơn tạo âm cao hơn; biên độ liên quan đến độ to."],
        ["Một xe đi được 240 m trong 40 s. Tốc độ trung bình của xe là bao nhiêu?", "6 m/s", ["4 m/s", "40 m/s", "9 600 m/s"], "Tốc độ", "v=s/t=240/40=6 m/s."],
        ["Để giảm tiếng vang rõ trong phòng rộng, vật liệu nào thường giúp hấp thụ âm tốt hơn?", "Rèm vải dày", ["Tấm kim loại phẳng", "Kính nhẵn", "Gạch men"], "Phản xạ âm", "Vật liệu mềm, xốp như rèm dày hấp thụ âm tốt hơn bề mặt cứng, nhẵn."],
        ["Một vật có khối lượng 2 kg. Trọng lượng gần đúng của vật trên Trái Đất là bao nhiêu? Lấy 10 N/kg.", "20 N", ["2 N", "12 N", "200 N"], "Trọng lượng", "P≈10m=10×2=20 N."],
        ["Khi dùng la bàn, kim thường định hướng gần theo hướng nào?", "Bắc – Nam", ["Đông – Tây", "Trên – dưới", "Không có hướng ổn định"], "Từ trường Trái Đất", "Kim la bàn chịu tác dụng của từ trường Trái Đất nên định hướng gần Bắc–Nam."],
        ["Cây đặt lâu trong tối không thể quang hợp bình thường chủ yếu vì thiếu yếu tố nào?", "Ánh sáng", ["Oxygen trong đất", "Âm thanh", "Lực ma sát"], "Quang hợp", "Ánh sáng cung cấp năng lượng cho quá trình quang hợp."]
      ],
      anh: [
        ["We ___ a documentary when the lights went out.", "were watching", ["watch", "are watching", "watched"], "Quá khứ tiếp diễn", "Hành động đang diễn ra trong quá khứ bị một sự việc khác xen vào: were watching.", { skill: "doc" }],
        ["If it rains tomorrow, we ___ the school trip.", "will postpone", ["postponed", "would postpone", "postponing"], "Câu điều kiện loại 1", "Mệnh đề if dùng hiện tại đơn; mệnh đề chính dùng will + động từ nguyên mẫu.", { skill: "doc" }],
        ["Listen: Why is the students' meeting moved to Friday?", "The hall is being repaired.", ["The teacher is ill.", "The students have an exam.", "The weather will be sunny."], "Nghe hiểu nguyên nhân", "The announcement says the meeting is moved because the hall is under repair.", { skill: "nghe", listenText: "The students' meeting will take place on Friday instead of Thursday because the main hall is being repaired." }],
        ["Listen: Where should the team meet before the match?", "At the sports centre entrance.", ["At the school library.", "At the bus station.", "In the science laboratory."], "Nghe hiểu địa điểm", "The coach tells the team to meet at the sports centre entrance.", { skill: "nghe", listenText: "Please meet at the entrance of the sports centre at half past two. The coach will take everyone to the match." }],
        ["Say in English: “Nếu chúng ta tái chế giấy, chúng ta sẽ giảm rác thải.”", "If we recycle paper, we will reduce waste.", ["If we will recycle paper, we reduce waste.", "If we recycled paper, we will reduce waste.", "If we recycle paper, we reduced waste."], "Câu điều kiện loại 1", "Mệnh đề if dùng hiện tại đơn; mệnh đề chính dùng will + động từ nguyên mẫu.", { skill: "noi", speaking: "If we recycle paper, we will reduce waste." }],
        ["Say in English: “Bạn nên đội mũ bảo hiểm khi đi xe đạp.”", "You should wear a helmet when you ride a bike.", ["You should to wear a helmet when you ride a bike.", "You should wearing a helmet when you ride a bike.", "You should wears a helmet when you ride a bike."], "Đưa ra lời khuyên", "Should đi với động từ nguyên mẫu không to.", { skill: "noi", speaking: "You should wear a helmet when you ride a bike." }],
        ["Choose the correct form: My friends ___ football at the moment.", "are playing", ["play", "plays", "played"], "Hiện tại tiếp diễn", "At the moment diễn tả việc đang xảy ra; friends đi với are + V-ing.", { skill: "doc" }],
        ["Listen: What time will the bus leave for the museum?", "At quarter past eight.", ["At half past seven.", "At quarter to nine.", "At ten o'clock."], "Nghe hiểu thời gian", "The announcement says the bus leaves at 8:15.", { skill: "nghe", listenText: "The class trip to the museum is on Thursday. Please be at the school gate by eight; the bus leaves at quarter past eight." }],
        ["Say in English: “Trong khi tôi đang đọc, em trai tôi đang nghe nhạc.”", "While I was reading, my younger brother was listening to music.", ["While I read, my younger brother listen to music.", "While I was reading, my younger brother were listening to music.", "While I am reading, my younger brother listened to music."], "Quá khứ tiếp diễn", "Hai hành động đang diễn ra đồng thời trong quá khứ dùng was/were + V-ing.", { skill: "noi", speaking: "While I was reading, my younger brother was listening to music." }]
      ]
    },
    "8": {
      toan: [
        ["Rút gọn (x²−9)/(x−3), với x≠3.", "x+3", ["x−3", "x²+3", "1"], "Phân thức đại số", "x²−9=(x−3)(x+3); rút gọn được x+3 khi x≠3."],
        ["Tam giác vuông có hai cạnh góc vuông 9 cm và 12 cm. Cạnh huyền dài bao nhiêu?", "15 cm", ["14 cm", "18 cm", "21 cm"], "Định lí Pythagore", "Cạnh huyền bằng √(9²+12²)=√225=15 cm."],
        ["Một hình thang có hai đáy 8 cm và 14 cm, chiều cao 5 cm. Diện tích là bao nhiêu?", "55 cm²", ["22 cm²", "70 cm²", "110 cm²"], "Diện tích hình thang", "S=(8+14)×5/2=55 cm²."],
        ["Giải phương trình 3x−7=11.", "x=6", ["x=4", "x=8", "x=18"], "Phương trình bậc nhất", "3x=18 nên x=6."],
        ["Phân tích x²−16 thành nhân tử.", "(x−4)(x+4)", ["(x−4)²", "(x−8)(x+2)", "x(x−16)"], "Hằng đẳng thức", "x²−16=x²−4²=(x−4)(x+4)."],
        ["Một hình bình hành có đáy 11 cm và chiều cao tương ứng 6 cm. Diện tích bằng bao nhiêu?", "66 cm²", ["34 cm²", "17 cm²", "132 cm²"], "Diện tích hình bình hành", "S=đáy×chiều cao=11×6=66 cm²."],
        ["Tìm x biết 2(x−3)=10.", "8", ["2", "5", "13"], "Phương trình bậc nhất", "Chia hai vế cho 2 được x−3=5, nên x=8."],
        ["Một tam giác đồng dạng với tam giác khác theo tỉ số độ dài 2:5. Tỉ số chu vi của chúng là bao nhiêu?", "2:5", ["4:25", "5:2", "8:125"], "Tam giác đồng dạng", "Chu vi các tam giác đồng dạng tỉ lệ với tỉ số các cạnh tương ứng."]
      ],
      khtn: [
        ["Một lực 300 N tác dụng vuông góc lên diện tích 0,015 m². Áp suất là bao nhiêu?", "20 000 Pa", ["4 500 Pa", "200 Pa", "45 000 Pa"], "Áp suất", "p=F/S=300/0,015=20 000 Pa."],
        ["Cân bằng phương trình Fe + O₂ → Fe₂O₃ bằng hệ số nguyên tối giản.", "4 : 3 : 2", ["2 : 1 : 1", "1 : 1 : 1", "2 : 3 : 2"], "Phương trình hóa học", "Phương trình cân bằng là 4Fe+3O₂→2Fe₂O₃."],
        ["Hòa tan 12 g chất tan để thu được 80 g dung dịch. Nồng độ phần trăm là bao nhiêu?", "15%", ["6,7%", "12%", "68%"], "Nồng độ dung dịch", "C%=12/80×100%=15%."],
        ["Một vật có khối lượng 1,2 kg và thể tích 0,0006 m³. Khối lượng riêng của vật là bao nhiêu?", "2 000 kg/m³", ["720 kg/m³", "500 kg/m³", "2 kg/m³"], "Khối lượng riêng", "D=m/V=1,2/0,0006=2 000 kg/m³."],
        ["Một khối khí trong xilanh bị nén chậm trong khi nhiệt độ gần như không đổi. Thể tích khí thay đổi thế nào?", "Giảm", ["Tăng", "Không thể thay đổi", "Chuyển thành chất rắn ngay"], "Chất khí và áp suất", "Nén khí làm giảm thể tích phần không gian khí chiếm chỗ."],
        ["Trong phản ứng hóa học, tổng số nguyên tử của mỗi nguyên tố trước và sau phản ứng:", "Được bảo toàn", ["Luôn tăng gấp đôi", "Luôn giảm còn một nửa", "Biến thành nguyên tố khác"], "Bảo toàn nguyên tử", "Phản ứng hóa học sắp xếp lại các nguyên tử; số nguyên tử mỗi nguyên tố được bảo toàn."],
        ["Một dung dịch có pH=9. Dung dịch đó có tính chất nào?", "Có tính base", ["Có tính acid", "Trung tính", "Không có nước"], "Thang pH", "Dung dịch có pH lớn hơn 7 có tính base."],
        ["Một vật nổi cân bằng trên mặt nước. Khi đó, độ lớn lực đẩy Archimedes so với trọng lượng vật thế nào?", "Bằng trọng lượng vật", ["Nhỏ hơn một nửa trọng lượng", "Lớn hơn vô hạn", "Bằng không"], "Lực đẩy Archimedes", "Vật nổi cân bằng khi lực đẩy hướng lên cân bằng trọng lượng hướng xuống."]
      ],
      anh: [
        ["They ___ in this neighbourhood since 2021.", "have lived", ["lived", "are living", "has lived"], "Hiện tại hoàn thành", "Since + mốc thời gian thường đi với hiện tại hoàn thành; chủ ngữ they dùng have.", { skill: "doc" }],
        ["The old bridge ___ last year.", "was repaired", ["repaired", "is repairing", "has repair"], "Câu bị động", "Câu bị động quá khứ đơn có dạng was/were + past participle.", { skill: "doc" }],
        ["Listen: What is the main purpose of the community garden?", "To grow vegetables for local families.", ["To sell sports equipment.", "To build a new car park.", "To teach people how to drive."], "Nghe hiểu mục đích", "The speaker explains that families can grow and share vegetables there.", { skill: "nghe", listenText: "The community garden gives local families a place to grow vegetables together. Volunteers also teach children how to care for plants." }],
        ["Listen: How can visitors reduce plastic waste at the festival?", "Bring a reusable cup.", ["Use a plastic bag for each drink.", "Leave bottles on the ground.", "Ask for extra disposable plates."], "Nghe hiểu giải pháp", "Visitors are encouraged to bring reusable cups.", { skill: "nghe", listenText: "To reduce plastic waste at the festival, please bring a reusable cup. Water refill stations will be available near the main stage." }],
        ["Say in English: “Cây cầu được xây dựng vào năm 1998.”", "The bridge was built in 1998.", ["The bridge built in 1998.", "The bridge was build in 1998.", "The bridge is built in 1998."], "Câu bị động quá khứ", "Câu bị động quá khứ dùng was/were + quá khứ phân từ; build có dạng built.", { skill: "noi", speaking: "The bridge was built in 1998." }],
        ["Say in English: “Tôi đã sống ở đây được ba năm.”", "I have lived here for three years.", ["I lived here since three years.", "I have live here for three years.", "I am living here for three years."], "Hiện tại hoàn thành", "Dùng have + past participle với for + khoảng thời gian.", { skill: "noi", speaking: "I have lived here for three years." }],
        ["Choose the correct form: The students ___ their project already.", "have finished", ["has finished", "finish", "are finish"], "Hiện tại hoàn thành", "The students là chủ ngữ số nhiều; already thường dùng với hiện tại hoàn thành.", { skill: "doc" }],
        ["Listen: What will the volunteers do on Sunday morning?", "Clean the river bank.", ["Paint the classroom.", "Plant trees near the station.", "Visit the history museum."], "Nghe hiểu hoạt động", "The notice says volunteers will clean the river bank on Sunday morning.", { skill: "nghe", listenText: "The youth club is meeting at the bridge at seven on Sunday morning. Volunteers will clean the river bank and collect rubbish." }],
        ["Say in English: “Nếu chúng ta tiết kiệm nước, chúng ta sẽ bảo vệ môi trường.”", "If we save water, we will protect the environment.", ["If we will save water, we protect the environment.", "If we saved water, we will protect the environment.", "If we save water, we protected the environment."], "Câu điều kiện loại 1", "Mệnh đề if dùng hiện tại đơn; mệnh đề chính dùng will + động từ nguyên mẫu.", { skill: "noi", speaking: "If we save water, we will protect the environment." }]
      ]
    },
    "9": {
      toan: [
        ["Giải phương trình x²−5x+6=0.", "x=2 hoặc x=3", ["x=−2 hoặc x=−3", "x=1 hoặc x=6", "x=−1 hoặc x=−6"], "Phương trình bậc hai", "Phân tích x²−5x+6=(x−2)(x−3), do đó x=2 hoặc x=3."],
        ["Đường tròn tâm O bán kính 5 cm. Dây AB cách tâm O một khoảng 3 cm. Độ dài AB là bao nhiêu?", "8 cm", ["6 cm", "10 cm", "4 cm"], "Dây cung đường tròn", "Đường vuông góc từ tâm đến dây chia đôi dây; nửa dây bằng √(5²−3²)=4 cm."],
        ["Trong tam giác vuông, cạnh đối góc α dài 5 cm, cạnh huyền 13 cm. sin α bằng bao nhiêu?", "5/13", ["12/13", "5/12", "13/5"], "Tỉ số lượng giác", "sin α=cạnh đối/cạnh huyền=5/13."],
        ["Đường thẳng y=2x−3 cắt trục tung tại điểm nào?", "(0; −3)", ["(−3; 0)", "(0; 2)", "(3; 0)"], "Hàm số bậc nhất", "Cho x=0 thì y=−3, nên giao điểm với trục tung là (0;−3)."],
        ["Giải phương trình x²−7x+12=0.", "x=3 hoặc x=4", ["x=−3 hoặc x=−4", "x=2 hoặc x=6", "x=1 hoặc x=12"], "Phương trình bậc hai", "x²−7x+12=(x−3)(x−4), nên nghiệm là 3 và 4."],
        ["Đường tròn bán kính 4 cm có diện tích bằng bao nhiêu?", "16π cm²", ["8π cm²", "4π cm²", "32π cm²"], "Đường tròn", "S=πr²=π×4²=16π cm²."],
        ["Trong tam giác vuông, cạnh kề góc α dài 8 cm và cạnh huyền dài 10 cm. cos α bằng bao nhiêu?", "4/5", ["3/5", "5/4", "5/8"], "Tỉ số lượng giác", "cos α=cạnh kề/cạnh huyền=8/10=4/5."],
        ["Gieo một con xúc xắc cân đối. Xác suất xuất hiện số chấm lớn hơn 4 là bao nhiêu?", "1/3", ["1/6", "1/2", "2/3"], "Xác suất", "Các kết quả lớn hơn 4 là 5 và 6; xác suất bằng 2/6=1/3."]
      ],
      khtn: [
        ["Điện trở 8 Ω mắc vào hiệu điện thế 12 V. Cường độ dòng điện là bao nhiêu?", "1,5 A", ["4 A", "20 A", "96 A"], "Định luật Ohm", "I=U/R=12/8=1,5 A."],
        ["Một allele trội A quy định tính trạng trội. Phép lai Aa × aa cho tỉ lệ kiểu hình trội là bao nhiêu?", "1/2", ["1/4", "3/4", "1"], "Di truyền", "Đời con gồm 1/2 Aa và 1/2 aa; một nửa biểu hiện tính trạng trội."],
        ["Trong lưới thức ăn, sinh vật phân giải có vai trò chính nào?", "Phân giải xác và chất thải, trả chất vô cơ về môi trường", ["Tạo ánh sáng cho sinh vật sản xuất", "Chỉ ăn sinh vật sản xuất", "Ngăn mọi dòng năng lượng"], "Hệ sinh thái", "Sinh vật phân giải phân hủy vật chất hữu cơ, góp phần tuần hoàn vật chất."],
        ["Đoạn mạch có hiệu điện thế 9 V và điện trở 3 Ω. Cường độ dòng điện bằng bao nhiêu?", "3 A", ["0,3 A", "6 A", "27 A"], "Định luật Ohm", "I=U/R=9/3=3 A."],
        ["Trong tế bào, phân tử DNA chủ yếu mang thông tin nào?", "Thông tin di truyền", ["Năng lượng ánh sáng", "Âm thanh", "Lực cơ học"], "Vật chất di truyền", "DNA mang thông tin di truyền của sinh vật."],
        ["Một quần thể gồm các cá thể như thế nào?", "Cùng loài, sống trong khu vực và thời gian xác định", ["Khác loài, sống ở mọi nơi", "Cùng kích thước nhưng khác loài", "Chỉ gồm sinh vật sản xuất"], "Quần thể sinh vật", "Quần thể là các cá thể cùng loài sống trong khu vực và thời gian xác định, có khả năng sinh sản."],
        ["Trong tế bào, quá trình nào chuyển thông tin từ mRNA thành chuỗi amino acid?", "Dịch mã", ["Nhân đôi DNA", "Quang hợp", "Thoát hơi nước"], "Biểu hiện thông tin di truyền", "Dịch mã diễn ra tại ribosome, sử dụng thông tin trên mRNA để tổng hợp chuỗi polypeptide."],
        ["Để giảm nguy cơ điện giật khi thiết bị có dấu hiệu hở dây, việc nên làm trước tiên là gì?", "Ngắt nguồn điện an toàn và báo người lớn hoặc người có chuyên môn", ["Chạm tay kiểm tra dây", "Đổ nước lên thiết bị", "Tiếp tục sử dụng nếu thiết bị còn chạy"], "An toàn điện", "Ngắt nguồn điện an toàn và nhờ người có chuyên môn xử lí; không chạm vào dây hở."]
      ],
      anh: [
        ["If I ___ more free time, I would join the school photography club.", "had", ["have", "will have", "am having"], "Câu điều kiện loại 2", "Câu điều kiện loại 2 dùng if + quá khứ đơn, would + động từ nguyên mẫu.", { skill: "doc" }],
        ["The science report ___ by our group yesterday.", "was completed", ["completed", "is completing", "has complete"], "Câu bị động", "Sự việc xảy ra yesterday nên dùng bị động quá khứ đơn was completed.", { skill: "doc" }],
        ["Listen: Why has the outdoor event been moved indoors?", "Heavy rain is expected.", ["The guest speaker is late.", "The equipment has arrived.", "The event starts earlier."], "Nghe hiểu nguyên nhân", "The announcement says the event is moved indoors because heavy rain is expected.", { skill: "nghe", listenText: "Because heavy rain is expected this afternoon, the outdoor event will now take place in the school hall." }],
        ["Listen: What must students submit by Monday?", "A short project proposal.", ["Their final examination.", "A permission form for a trip.", "A library card."], "Nghe hiểu yêu cầu", "Students are asked to submit a short project proposal by Monday.", { skill: "nghe", listenText: "Please submit a short proposal for your science project by Monday morning. The final project will be due next month." }],
        ["Say in English: “Nếu tôi biết câu trả lời, tôi sẽ giải thích cho bạn.”", "If I knew the answer, I would explain it to you.", ["If I know the answer, I would explain it to you.", "If I knew the answer, I will explain it to you.", "If I would know the answer, I explained it to you."], "Câu điều kiện loại 2", "Dùng if + quá khứ đơn và would + động từ nguyên mẫu cho tình huống giả định.", { skill: "noi", speaking: "If I knew the answer, I would explain it to you." }],
        ["Say in English: “Bức tranh này được vẽ bởi một học sinh lớp 9.”", "This picture was painted by a ninth-grade student.", ["This picture painted by a ninth-grade student.", "This picture was paint by a ninth-grade student.", "This picture is painting by a ninth-grade student."], "Câu bị động", "Câu bị động quá khứ đơn dùng was + past participle; paint → painted.", { skill: "noi", speaking: "This picture was painted by a ninth-grade student." }],
        ["Choose the correct form: If she ___ earlier, she would catch the first bus.", "left", ["leaves", "will leave", "would leave"], "Câu điều kiện loại 2", "Câu điều kiện loại 2 dùng if + quá khứ đơn và would + động từ nguyên mẫu.", { skill: "doc" }],
        ["Listen: Which document should applicants bring to the interview?", "A completed application form.", ["A sports certificate.", "A library receipt.", "A train ticket."], "Nghe hiểu yêu cầu", "The speaker asks applicants to bring a completed application form.", { skill: "nghe", listenText: "Students applying for the summer programme should arrive at nine on Monday and bring a completed application form to the interview." }],
        ["Say in English: “Cô giáo nói rằng chúng tôi cần nộp dự án vào thứ Sáu.”", "The teacher said that we had to submit the project on Friday.", ["The teacher said that we have submit the project on Friday.", "The teacher says that we had submit the project on Friday.", "The teacher said us to submitted the project on Friday."], "Câu tường thuật", "Trong câu tường thuật lùi thì, have to thường chuyển thành had to.", { skill: "noi", speaking: "The teacher said that we had to submit the project on Friday." }]
      ]
    }
  };

  function moRongNganHang() {
    ["6", "7", "8", "9"].forEach((khoi) => {
      const bank = nganHangCauHoi[khoi];
      if (bank.toan.length < 50) bank.toan.push(...moRongToan(khoi).slice(0, 50 - bank.toan.length));
      if (bank.khtn.length < 48) bank.khtn.push(...moRongKHTN(khoi).slice(0, 48 - bank.khtn.length));
      ["doc", "nghe", "noi"].forEach((skill) => {
        const skillBank = bank.anh.filter((question) => question.skill === skill);
        if (skillBank.length < 35) {
          bank.anh.push(...moRongTiengAnh(skill).slice(0, 35 - skillBank.length));
        }
      });
      const additions = questionBankAdditions[khoi];
      ["toan", "khtn"].forEach((subject) => {
        const existing = new Set(bank[subject].map((item) => item.question.trim().toLocaleLowerCase("vi")));
        additions[subject].forEach(([question, answer, wrong, topic, explanation]) => {
          const key = question.trim().toLocaleLowerCase("vi");
          if (!existing.has(key)) {
            bank[subject].push(taoCauTracNghiem(question, answer, wrong, topic, explanation));
            existing.add(key);
          }
        });
      });
      additions.anh.forEach(([question, answer, wrong, topic, explanation, extra]) => {
        const key = question.trim().toLocaleLowerCase("vi");
        if (!bank.anh.some((item) => item.question.trim().toLocaleLowerCase("vi") === key)) {
          bank.anh.push(taoCauTracNghiem(question, answer, wrong, topic, explanation, extra));
        }
      });
    });
  }
  return {
    questionBank: nganHangCauHoi,
    taoCauTracNghiem,
    moRongToan,
    moRongHSGToan,
    moRongThuThachToan,
    moRongBoTroToan,
    moRongKHTN,
    moRongKHTNBoMon,
    moRongThuThachKHTN,
    moRongThuThachTiengAnh,
    moRongTiengAnh,
    moRongNganHang
  };
});
