(() => {
  const { exercise: q, register } = window.studyMapData;
  const levels=["nhan-biet","nhan-biet","nhan-biet","nhan-biet","nhan-biet","thong-hieu","thong-hieu","thong-hieu","thong-hieu","thong-hieu","van-dung","van-dung","van-dung","van-dung","van-dung","van-dung-cao","van-dung-cao","van-dung-cao","van-dung-cao","van-dung-cao"];
  const units=[
    ["Máy tính và dữ liệu","Máy tính xử lí dữ liệu số. Dữ liệu có thể là văn bản, số, hình ảnh, âm thanh và video; cần lưu ở định dạng phù hợp.",["dữ liệu","định dạng","ký tự","bit/byte"]],
    ["Hệ điều hành và tệp","Hệ điều hành quản lí thiết bị, tệp và phần mềm. Tên tệp và sơ đồ thư mục giúp quản lí dữ liệu có hệ thống.",["tệp","thư mục","phần mềm","hệ điều hành"]],
    ["Mạng máy tính và Internet","Mạng cho phép chia sẻ tài nguyên và dữ liệu. Internet là mạng các mạng; cần bảo vệ kết nối bằng mật khẩu và cài đặt an toàn.",["LAN","Internet","địa chỉ IP","băng thông"]],
    ["Tổ chức và tìm kiếm dữ liệu","Cơ sở dữ liệu lưu trữ dữ liệu có cấu trúc. Tìm kiếm trong bảng cần chọn điều kiện lọc rõ ràng.",["bản ghi","trường","khóa","bộ lọc"]],
    ["Lập trình Scratch cơ bản","Scratch dùng các khối lệnh để tạo chương trình. Chương trình gồm sự kiện, hành động và vòng lặp.",["khối lệnh","sự kiện","vòng lặp","nhân vật"]],
    ["Biến và phép toán","Biến dùng lưu trữ giá trị và thay đổi trong chương trình. Tên biến có ý nghĩa; phép toán có thứ tự ưu tiên.",["biến","hằng","toán tử","biểu thức"]],
    ["Cấu trúc rẽ nhánh","Câu lệnh điều kiện thực hiện nhánh khác nhau dựa trên điều kiện đúng/sai. Dùng if-then hoặc if-else.",["điều kiện","if","else","giá trị logic"]],
    ["Vòng lặp","Vòng lặp lặp lại một chuỗi lệnh khi điều kiện còn đúng. Số lần lặp cần hữu hạn để tránh vòng lặp vô tận.",["for","while","điều kiện dừng","bộ đếm"]],
    ["Tạo trang web HTML","HTML mô tả cấu trúc trang bằng thẻ. CSS trang trí màu sắc, chữ và bố cục; liên kết dẫn đến tài nguyên.",["thẻ HTML","thuộc tính","liên kết","CSS"]],
    ["Thiết kế nội dung số","Nội dung số cần trực quan, dễ đọc, có cấu trúc và nguồn tham khảo. Trình bày thông tin bằng bảng, biểu đồ hoặc hình ảnh.",["bố cục","biểu đồ","ngôn ngữ hình ảnh","nguồn trích dẫn"]],
    ["An toàn và đạo đức số","Không gửi mật khẩu, không sao chép trái phép và không lan truyền tin sai. Ghi nguồn và tôn trọng quyền riêng tư.",["mật khẩu mạnh","tin giả","bản quyền","riêng tư"]],
    ["Giải quyết vấn đề","Giải bài toán bằng phân tích yêu cầu, chia nhỏ công việc, lập thuật toán, kiểm thử và sửa lỗi.",["phân tích","thuật toán","kiểm thử","gỡ lỗi"]]
  ];
  function make(i,u,j){const n=j+1,v=j%4,b=u[2][v],unitTerms=new Set(u[2]),distractors=units.flatMap((other,k)=>k===i?[]:other[2]).filter(term=>!unitTerms.has(term)),choices=[b];for(let offset=j;choices.length<4;offset+=1){const distractor=distractors[offset%distractors.length];if(!choices.includes(distractor))choices.push(distractor);}const p=[`Trong bài “${u[0]}”, từ khóa nào dưới đây thuộc nhóm kiến thức trọng tâm?`,`Từ khóa nào được xếp vào nội dung bài “${u[0]}”?`,`Khi ôn bài “${u[0]}”, cần nhớ thuật ngữ nào dưới đây?`,`Thuật ngữ nào dưới đây gắn trực tiếp với bài “${u[0]}”?`];return q(`t7-b${String(i+1).padStart(2,"0")}-q${String(n).padStart(2,"0")}`,levels[j],p[Math.floor(j/5)],choices,0,u[1]);}
  const lessons=units.map((u,i)=>({id:`tinhoc7-bai-${i+1}`,title:`Bài ${i+1}: ${u[0]}`,area:u[0],theory:u[1],exercises:Array.from({length:20},(_,j)=>make(i,u,j))}));
  register(7,"tinhoc",{title:"Tin học 7",lessons,exams:[
    {id:"t7-15p",type:"15p",title:"Kiểm tra 15 phút · Tin học 7",duration:15,questionIds:["t7-b01-q01","t7-b03-q02","t7-b05-q03","t7-b08-q04","t7-b10-q05"],rubric:"Mỗi câu đúng 2 điểm; tổng 10 điểm."},
    {id:"t7-giuaki",type:"giuaki",title:"Kiểm tra giữa kì · Tin học 7",duration:45,questionIds:["t7-b02-q11","t7-b04-q12","t7-b07-q13","t7-b09-q14","t7-b12-q15"],rubric:"Mỗi câu đúng 2 điểm; tổng 10 điểm."},
    {id:"t7-cuoiki",type:"cuoiki",title:"Kiểm tra cuối kì · Tin học 7",duration:60,questionIds:["t7-b05-q16","t7-b08-q17","t7-b09-q18","t7-b11-q19","t7-b12-q20"],rubric:"Mỗi câu đúng 2 điểm; tổng 10 điểm."}
  ]});
})();