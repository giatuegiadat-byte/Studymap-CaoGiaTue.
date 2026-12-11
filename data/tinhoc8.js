(() => {
  const {exercise:q,register}=window.studyMapData;
  const levels=["nhan-biet","nhan-biet","nhan-biet","nhan-biet","nhan-biet","thong-hieu","thong-hieu","thong-hieu","thong-hieu","thong-hieu","van-dung","van-dung","van-dung","van-dung","van-dung","van-dung-cao","van-dung-cao","van-dung-cao","van-dung-cao","van-dung-cao"];
  const units=[
    ["Máy tính và hệ điều hành","Biết các thành phần phần cứng, phần mềm và vai trò của hệ điều hành giúp sử dụng, khởi động, quản lí tệp và bảo trì máy tính hiệu quả.",["CPU","RAM","hệ điều hành","driver"]],
    ["Lưu trữ dữ liệu","Dữ liệu được tổ chức thành tệp, thư mục và phân vùng. Sao lưu định kì và mã hóa giúp hạn chế mất mát và rò rỉ dữ liệu.",["tệp","thư mục","sao lưu","mã hóa"]],
    ["Mạng và Internet","Mạng LAN kết nối các thiết bị trong phạm vi hạn chế; Internet kết nối mạng toàn cầu. Cấu hình phải có địa chỉ, cổng và giao thức phù hợp.",["LAN","WAN","router","giao thức"]],
    ["Tìm kiếm và đánh giá thông tin","Thông tin tin cậy cần có nguồn rõ, tác giả, ngày cập nhật, bằng chứng và mục đích; phải kiểm tra chéo với nhiều nguồn.",["từ khóa","nguồn tin","đối chiếu","chứng cứ"]],
    ["Phần mềm bảng tính","Bảng tính gồm ô, hàng, cột và công thức. Tên ô tham chiếu dữ liệu; hàm SUM, AVERAGE, IF hỗ trợ xử lí dữ liệu.",["ô tính","hàng/cột","hàm","biểu đồ"]],
    ["Định dạng và sắp xếp dữ liệu","Định dạng làm dữ liệu dễ đọc; bộ lọc và sắp xếp giúp tìm quy luật. Kiểu dữ liệu phải đúng để tính toán hoặc lọc chính xác.",["định dạng","lọc","sắp xếp","kiểu dữ liệu"]],
    ["Lập trình Python cơ bản","Python dùng cú pháp rõ ràng, biến lưu dữ liệu và hàm print/input trao đổi với người dùng. Chương trình thực thi theo thứ tự.",["biến","print","input","kiểu dữ liệu"]],
    ["Cấu trúc điều khiển Python","Câu lệnh if xử lí rẽ nhánh; for và while xử lí lặp. Indentation của Python xác định khối lệnh.",["if","for","while","indentation"]],
    ["Danh sách và hàm","Danh sách lưu tập hợp giá trị theo vị trí. Hàm đóng gói tác vụ, nhận tham số và có thể trả kết quả.",["danh sách","chỉ số","hàm","tham số"]],
    ["Trang web HTML/CSS","HTML tạo cấu trúc, CSS tạo giao diện. Semantic HTML và CSS responsive giúp trang dễ đọc trên nhiều thiết bị.",["HTML","CSS","semantic","responsive"]],
    ["An ninh mạng","Mật khẩu mạnh, xác thực hai bước và cập nhật phần mềm là biện pháp bảo vệ. Không cung cấp mã xác thực cho người lạ.",["mật khẩu","OTP","phần mềm độc hại","sao lưu"]],
    ["Ứng dụng Tin học vào dự án","Dự án cần xác định vấn đề, thu thập dữ liệu, chọn công cụ, lập kế hoạch, kiểm tra và công bố kết quả.",["yêu cầu","dữ liệu","kiểm thử","báo cáo"]]
  ];
  function make(i,u,j){const n=j+1,v=j%4,b=u[2][v],unitTerms=new Set(u[2]),distractors=units.flatMap((other,k)=>k===i?[]:other[2]).filter(term=>!unitTerms.has(term)),c=[b];for(let offset=j; c.length<4;offset+=1){const distractor=distractors[offset%distractors.length];if(!c.includes(distractor))c.push(distractor);}const p=[`Trong bài “${u[0]}”, từ khóa nào dưới đây thuộc nhóm kiến thức trọng tâm?`,`Từ khóa nào được xếp vào nội dung bài “${u[0]}”?`,`Khi ôn bài “${u[0]}”, cần nhớ thuật ngữ nào dưới đây?`,`Thuật ngữ nào dưới đây gắn trực tiếp với bài “${u[0]}”?`];return q(`t8-b${String(i+1).padStart(2,"0")}-q${String(n).padStart(2,"0")}`,levels[j],p[Math.floor(j/5)],c,0,u[1]);}
  const lessons=units.map((u,i)=>({id:`tinhoc8-bai-${i+1}`,title:`Bài ${i+1}: ${u[0]}`,area:u[0],theory:u[1],exercises:Array.from({length:20},(_,j)=>make(i,u,j))}));
  register(8,"tinhoc",{title:"Tin học 8",lessons,exams:[
    {id:"t8-15p",type:"15p",title:"Kiểm tra 15 phút · Tin học 8",duration:15,questionIds:["t8-b01-q01","t8-b03-q02","t8-b05-q03","t8-b09-q04","t8-b10-q05"],rubric:"Mỗi câu đúng 2 điểm; tổng 10 điểm."},
    {id:"t8-giuaki",type:"giuaki",title:"Kiểm tra giữa kì · Tin học 8",duration:45,questionIds:["t8-b02-q11","t8-b05-q12","t8-b07-q13","t8-b09-q14","t8-b12-q15"],rubric:"Mỗi câu đúng 2 điểm; tổng 10 điểm."},
    {id:"t8-cuoiki",type:"cuoiki",title:"Kiểm tra cuối kì · Tin học 8",duration:60,questionIds:["t8-b06-q16","t8-b08-q17","t8-b09-q18","t8-b11-q19","t8-b12-q20"],rubric:"Mỗi câu đúng 2 điểm; tổng 10 điểm."}
  ]});
})();