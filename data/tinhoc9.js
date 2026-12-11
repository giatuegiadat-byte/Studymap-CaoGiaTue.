(() => {
  const {exercise:q,register}=window.studyMapData;
  const levels=["nhan-biet","nhan-biet","nhan-biet","nhan-biet","nhan-biet","thong-hieu","thong-hieu","thong-hieu","thong-hieu","thong-hieu","van-dung","van-dung","van-dung","van-dung","van-dung","van-dung-cao","van-dung-cao","van-dung-cao","van-dung-cao","van-dung-cao"];
  const units=[
    ["Máy tính, hệ điều hành và mạng","Máy tính xử lí dữ liệu theo phần cứng và phần mềm. Hệ điều hành quản lí tài nguyên; mạng cho phép chia sẻ thông tin.",["phần cứng","phần mềm","hệ điều hành","mạng"]],
    ["Dữ liệu và cơ sở dữ liệu","Cơ sở dữ liệu lưu trữ dữ liệu có cấu trúc để truy vấn, cập nhật và bảo đảm tính nhất quán.",["bản ghi","trường","khóa chính","bảng"]],
    ["SQL cơ bản","SQL truy vấn và cập nhật dữ liệu bằng SELECT, WHERE, INSERT, UPDATE và DELETE. Điều kiện lọc và khóa giúp truy vấn chính xác.",["SELECT","WHERE","INSERT","JOIN"]],
    ["Tư duy thuật toán","Thuật toán là dãy bước hữu hạn, xác định để giải bài toán. Có thể mô tả bằng sơ đồ khối, giả mã hoặc chương trình.",["đầu vào","đầu ra","bước hữu hạn","truy vết"]],
    ["Lập trình Python nâng cao","Hàm, danh sách, xâu và từ điển là công cụ tổ chức dữ liệu. Chương trình phải xử lí đầu vào, lỗi và trường hợp đặc biệt.",["hàm","xâu","danh sách","từ điển"]],
    ["Xử lí tệp trong Python","Chương trình có thể đọc/ghi tệp văn bản bằng chế độ phù hợp. Phải đóng tệp hoặc dùng with để quản lí tài nguyên.",["open","read","write","with"]],
    ["Cấu trúc dữ liệu","Danh sách, ngăn xếp, hàng đợi và tập hợp phù hợp với các thao tác khác nhau; chọn cấu trúc dựa trên dữ liệu và truy cập cần làm.",["ngăn xếp","hàng đợi","tập hợp","danh sách"]],
    ["Trí tuệ nhân tạo cơ bản","AI sử dụng dữ liệu và mô hình để nhận diện, dự đoán hoặc tạo nội dung. Kết quả cần đánh giá độ chính xác và thiên lệch.",["dữ liệu huấn luyện","mô hình","dự đoán","độ chính xác"]],
    ["Hệ thống nhúng","Hệ thống nhúng kết hợp phần cứng, phần mềm để điều khiển thiết bị. Cảm biến thu dữ liệu; bộ điều khiển xử lí và điều khiển cơ cấu.",["cảm biến","vi điều khiển","bộ truyền động","phản hồi"]],
    ["Thiết kế web và ứng dụng","Ứng dụng web gồm giao diện, logic và dữ liệu. Thiết kế cần rõ mục tiêu, tương thích thiết bị, kiểm thử và bảo trì.",["HTML/CSS","JavaScript","phản hồi người dùng","kiểm thử"]],
    ["An toàn và trách nhiệm số","Bảo vệ dữ liệu bằng mật khẩu, xác thực, mã hóa và phân quyền; tránh tin giả, bắt nạt trực tuyến và truy cập trái phép.",["xác thực","phân quyền","mã hóa","bảo vệ dữ liệu"]],
    ["Dự án Tin học","Dự án nghiêm túc bắt đầu từ vấn đề thực tế, phân công vai trò, thu thập dữ liệu, kiểm thử và đánh giá sản phẩm.",["đặc tả","nguyên mẫu","kiểm thử","đánh giá"]]
  ];
  function make(i,u,j){const n=j+1,v=j%4,b=u[2][v],unitTerms=new Set(u[2]),distractors=units.flatMap((other,k)=>k===i?[]:other[2]).filter(term=>!unitTerms.has(term)),c=[b];for(let offset=j;c.length<4;offset+=1){const distractor=distractors[offset%distractors.length];if(!c.includes(distractor))c.push(distractor);}const p=[`Trong bài “${u[0]}”, từ khóa nào dưới đây thuộc nhóm kiến thức trọng tâm?`,`Từ khóa nào được xếp vào nội dung bài “${u[0]}”?`,`Khi ôn bài “${u[0]}”, cần nhớ thuật ngữ nào dưới đây?`,`Thuật ngữ nào dưới đây gắn trực tiếp với bài “${u[0]}”?`];return q(`t9-b${String(i+1).padStart(2,"0")}-q${String(n).padStart(2,"0")}`,levels[j],p[Math.floor(j/5)],c,0,u[1]);}
  const lessons=units.map((u,i)=>({id:`tinhoc9-bai-${i+1}`,title:`Bài ${i+1}: ${u[0]}`,area:u[0],theory:u[1],exercises:Array.from({length:20},(_,j)=>make(i,u,j))}));
  register(9,"tinhoc",{title:"Tin học 9",lessons,exams:[
    {id:"t9-15p",type:"15p",title:"Kiểm tra 15 phút · Tin học 9",duration:15,questionIds:["t9-b01-q01","t9-b03-q02","t9-b05-q03","t9-b08-q04","t9-b10-q05"],rubric:"Mỗi câu đúng 2 điểm; tổng 10 điểm."},
    {id:"t9-giuaki",type:"giuaki",title:"Kiểm tra giữa kì · Tin học 9",duration:45,questionIds:["t9-b02-q11","t9-b04-q12","t9-b07-q13","t9-b09-q14","t9-b12-q15"],rubric:"Mỗi câu đúng 2 điểm; tổng 10 điểm."},
    {id:"t9-cuoiki",type:"cuoiki",title:"Kiểm tra cuối kì · Tin học 9",duration:60,questionIds:["t9-b04-q16","t9-b07-q17","t9-b08-q18","t9-b11-q19","t9-b12-q20"],rubric:"Mỗi câu đúng 2 điểm; tổng 10 điểm."}
  ]});
})();