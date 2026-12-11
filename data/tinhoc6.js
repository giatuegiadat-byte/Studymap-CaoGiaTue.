(() => {
  const { exercise: q, register } = window.studyMapData;
  const levels = ["nhan-biet","nhan-biet","nhan-biet","nhan-biet","nhan-biet","thong-hieu","thong-hieu","thong-hieu","thong-hieu","thong-hieu","van-dung","van-dung","van-dung","van-dung","van-dung","van-dung-cao","van-dung-cao","van-dung-cao","van-dung-cao","van-dung-cao"];
  const units = [
    ["Máy tính và thiết bị","Máy tính gồm thiết bị nhập, xử lí, lưu trữ và xuất thông tin. Chuột và bàn phím dùng nhập dữ liệu; màn hình và máy in dùng xuất dữ liệu.",["thiết bị nhập","thiết bị xuất","bộ xử lí","bộ nhớ"]],
    ["Thông tin và xử lí thông tin","Thông tin giúp con người hiểu và ra quyết định. Máy tính thu nhận, lưu trữ, xử lí và truyền thông tin.",["thông tin","biểu diễn dữ liệu","xử lí thông tin","truyền thông tin"]],
    ["Hệ điều hành","Hệ điều hành quản lí phần cứng, phần mềm, tệp và tài nguyên của máy tính. Có thể tạo thư mục, đổi tên, sao chép và xóa tệp.",["hệ điều hành","tệp","thư mục","cắt/dán"]],
    ["Lưu trữ và tổ chức thông tin","Tên tệp nên mô tả nội dung. Thư mục giúp sắp xếp tệp theo chủ đề để tìm kiếm, sao lưu và chia sẻ thuận tiện.",["định dạng tệp","cây thư mục","sao lưu","đổi tên"]],
    ["Soạn thảo văn bản","Văn bản gồm chữ, số, hình ảnh và định dạng. Các thao tác cơ bản gồm gõ, chọn, sao chép, cắt, dán, hoàn tác và định dạng.",["chọn văn bản","định dạng","sao chép","hoàn tác"]],
    ["Tạo bài trình chiếu","Bài trình chiếu gồm các trang; mỗi trang có tiêu đề, nội dung và hình ảnh phù hợp. Tránh quá nhiều chữ và hiệu ứng gây rối.",["trang chiếu","tiêu đề","hình ảnh","bố cục"]],
    ["Xử lí ảnh cơ bản","Ảnh số có thể cắt, đổi kích thước, xoay, điều chỉnh độ sáng và lưu lại. Luôn giữ bản gốc hoặc dùng tên mới.",["cắt ảnh","xoay ảnh","độ phân giải","lưu ảnh"]],
    ["Tìm kiếm thông tin","Tìm kiếm cần từ khóa rõ ràng, kết hợp dấu ngoặc hoặc từ khóa đặc trưng và đối chiếu ít nhất hai nguồn đáng tin cậy.",["từ khóa","máy tìm kiếm","nguồn tin","phép lọc"]],
    ["Mạng máy tính","Mạng cho phép các máy kết nối và chia sẻ dữ liệu. Internet là mạng toàn cầu; điện thoại, máy tính có thể truy cập Internet.",["mạng LAN","Internet","đường truyền","địa chỉ website"]],
    ["An toàn thông tin","Không chia sẻ mật khẩu, thông tin cá nhân hoặc nhấp liên kết lạ. Dùng mật khẩu mạnh và cập nhật phần mềm.",["mật khẩu","bảo mật","malware","thông tin cá nhân"]],
    ["Quyền và trách nhiệm số","Khi sử dụng tài liệu của người khác cần ghi nguồn, xin phép nếu có yêu cầu và không lan truyền nội dung sai lệch.",["bản quyền","trích dẫn","giấy phép","bắt nạt trực tuyến"]],
    ["Ứng xử khi gặp sự cố","Khi máy lỗi hoặc mất dữ liệu, giữ bình tĩnh, ghi lại hiện tượng, khởi động lại hoặc hỏi người lớn/người có thẩm quyền.",["khởi động lại","báo sự cố","sao lưu","kiểm tra kết nối"]]
  ];
  function make(unitIndex, unit, index) {
    const n = index + 1, v = index % 5;
    const base = unit[2][v % unit[2].length];
    const unitTerms = new Set(unit[2]);
    const distractors = units.flatMap((otherUnit, otherIndex) =>
      otherIndex === unitIndex ? [] : otherUnit[2]
    ).filter((term) => !unitTerms.has(term));
    const choices = [base];
    for (let offset = index; choices.length < 4; offset += 1) {
      const distractor = distractors[offset % distractors.length];
      if (!choices.includes(distractor)) choices.push(distractor);
    }
    const stems = [
      `Trong bài “${unit[0]}”, từ khóa nào dưới đây thuộc nhóm kiến thức trọng tâm?`,
      `Từ khóa nào được xếp vào nội dung bài “${unit[0]}”?`,
      `Khi ôn bài “${unit[0]}”, cần nhớ thuật ngữ nào dưới đây?`,
      `Thuật ngữ nào dưới đây gắn trực tiếp với bài “${unit[0]}”?`
    ];
    return q(`t6-b${String(unitIndex + 1).padStart(2,"0")}-q${String(n).padStart(2,"0")}`, levels[index], stems[Math.floor(index / 5)], choices, 0, unit[1]);
  }
  const lessons = units.map((unit, i) => ({id:`tinhoc6-bai-${i+1}`, title:`Bài ${i+1}: ${unit[0]}`, area:unit[0], theory:unit[1], exercises:Array.from({length:20},(_,j)=>make(i,unit,j))}));
  register(6,"tinhoc",{title:"Tin học 6 · Định hướng tin học",lessons,exams:[
    {id:"t6-15p",type:"15p",title:"Kiểm tra 15 phút · Tin học 6",duration:15,questionIds:["t6-b01-q01","t6-b03-q02","t6-b05-q03","t6-b09-q04","t6-b10-q05"],rubric:"Mỗi câu đúng 2 điểm; tổng 10 điểm."},
    {id:"t6-giuaki",type:"giuaki",title:"Kiểm tra giữa kì · Tin học 6",duration:45,questionIds:["t6-b02-q11","t6-b04-q12","t6-b06-q13","t6-b08-q14","t6-b12-q15"],rubric:"Mỗi câu đúng 2 điểm; tổng 10 điểm."},
    {id:"t6-cuoiki",type:"cuoiki",title:"Kiểm tra cuối kì · Tin học 6",duration:60,questionIds:["t6-b05-q16","t6-b07-q17","t6-b09-q18","t6-b10-q19","t6-b12-q20"],rubric:"Mỗi câu đúng 2 điểm; tổng 10 điểm."}
  ]});
})();