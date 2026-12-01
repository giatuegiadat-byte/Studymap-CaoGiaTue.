(() => {
  const { exercise: q, register } = window.studyMapData;
  const levels = [
    "nhan-biet", "nhan-biet", "nhan-biet", "nhan-biet", "nhan-biet",
    "thong-hieu", "thong-hieu", "thong-hieu", "thong-hieu", "thong-hieu",
    "van-dung", "van-dung", "van-dung", "van-dung", "van-dung",
    "van-dung-cao", "van-dung-cao", "van-dung-cao", "van-dung-cao", "van-dung-cao"
  ];
  const commonWrongSentences = [
    "She don't enjoys it.",
    "They is doing it yesterday.",
    "He can to do it."
  ];
  const curriculum = [
    {
      title: "Leisure time",
      theory: "Từ vựng về hoạt động giải trí. Các cấu trúc be keen on, be fond of và be interested in đi với danh từ hoặc V-ing; prefer thường dùng prefer V-ing to V-ing.",
      groups: [
        [["A hobby of making pictures with a camera is ___.", "photography"], ["People play songs on a musical ___.", "instrument"], ["A person who reads for pleasure is a ___.", "bookworm"], ["Making small copies of cars or planes is ___.", "model making"], ["A board game played with black and white pieces is ___.", "chess"]],
        [["I am keen ___ playing badminton.", "on"], ["She is fond ___ drawing cartoons.", "of"], ["They are interested ___ learning karate.", "in"], ["He prefers cycling ___ walking.", "to"], ["Mai enjoys ___ photos in her free time.", "taking"]],
        [["Tom likes ___ (make) models after school.", "making"], ["My friends are keen on ___ (play) chess.", "playing"], ["I prefer ___ (read) to watching television.", "reading"], ["Lan is interested in ___ (learn) the guitar.", "learning"], ["We enjoy ___ (cycle) around the lake.", "cycling"]],
        [["Choose the correct sentence about a hobby.", "She is fond of collecting postcards."], ["Choose the correct sentence about leisure time.", "They prefer swimming to jogging."], ["Choose the correct sentence about an interest.", "Nam is interested in learning the guitar."], ["Choose the correct sentence about a hobby.", "I enjoy making models at weekends."], ["Choose the correct sentence about a preference.", "My sister is keen on playing volleyball."]]
      ]
    },
    {
      title: "Life in the countryside",
      theory: "Từ vựng về cuộc sống nông thôn. Dùng tính từ so sánh hơn với than; tính từ ngắn thường thêm -er, tính từ dài dùng more. Dùng much/a lot để nhấn mạnh so sánh hơn.",
      groups: [
        [["A person who grows crops is a ___.", "farmer"], ["A place where cows and sheep are kept is a ___.", "farm"], ["A small stream in the countryside is a ___.", "brook"], ["A field where rice is grown is a ___.", "paddy field"], ["A vehicle often used to carry farm goods is a ___.", "tractor"]],
        [["The village is ___ (quiet) than the town.", "quieter"], ["This road is ___ (narrow) than the main road.", "narrower"], ["The countryside is ___ (peaceful) than the city.", "more peaceful"], ["The hill is ___ (high) than that one.", "higher"], ["Life here is ___ (colourful) than I expected.", "more colourful"]],
        [["The country lane is much ___ than the highway. (safe)", "safer"], ["This is the ___ route to the village. (short)", "shortest"], ["The harvest was ___ this year than last year. (good)", "better"], ["The river is ___ now than it was in summer. (wide)", "wider"], ["The countryside is a lot ___ than the city at night. (quiet)", "quieter"]],
        [["Choose the correct comparison.", "The village is quieter than the town."], ["Choose the correct comparison.", "This farm is more peaceful than the factory."], ["Choose the correct comparison.", "The new road is wider than the old one."], ["Choose the correct comparison.", "This is the most beautiful field in the area."], ["Choose the correct comparison.", "The countryside is much less crowded than the city."]]
      ]
    },
    {
      title: "Teenagers",
      theory: "Từ vựng về đời sống tuổi teen. Nói về sở thích với be interested in/be fond of + V-ing; dùng should/shouldn't để khuyên. Có thể dùng because, so và although để nối ý.",
      groups: [
        [["A person of about thirteen to nineteen years old is a ___.", "teenager"], ["A website where people share posts and photos is social ___.", "media"], ["A feeling of worry or pressure is ___.", "stress"], ["A person who gives help without pay is a ___.", "volunteer"], ["An activity done for enjoyment is a ___.", "hobby"]],
        [["You ___ get enough sleep to stay healthy.", "should"], ["You ___ spend all night online.", "shouldn't"], ["She is interested in ___ (join) the music club.", "joining"], ["Many teenagers use social media ___ keep in touch.", "to"], ["He stayed home ___ he had a headache.", "because"]],
        [["I feel tired, so I ___ take a short break.", "should"], ["Although the task was difficult, they ___ it together.", "completed"], ["She enjoys ___ (volunteer) at the local library.", "volunteering"], ["You should talk ___ a trusted adult about stress.", "to"], ["He turned off his phone ___ he could focus on homework.", "so"]],
        [["Choose the correct sentence giving advice.", "You should take regular breaks from your screen."], ["Choose the correct sentence about an interest.", "Mai is interested in joining the art club."], ["Choose the correct sentence with although.", "Although it was late, they finished the project."], ["Choose the correct sentence about teenagers.", "Teenagers often share their ideas with friends."], ["Choose the correct sentence with because.", "He stayed home because he felt unwell."]]
      ]
    },
    {
      title: "Ethnic groups of Viet Nam",
      theory: "Từ vựng về các dân tộc, nhà ở và văn hóa Việt Nam. Dùng câu hỏi Wh- phù hợp: who hỏi người, where hỏi nơi chốn, how many hỏi số lượng đếm được, và which hỏi lựa chọn.",
      groups: [
        [["A traditional house raised above the ground is a ___.", "stilt house"], ["A group of people with a shared culture is an ethnic ___.", "group"], ["A musical instrument made from bamboo may be a ___.", "bamboo flute"], ["A special event celebrated by a community is a ___.", "festival"], ["The clothes traditionally worn by a group are its traditional ___.", "costumes"]],
        [["___ do the Ede people often live? — In the Central Highlands.", "Where"], ["___ people live in this village? — About 500.", "How many"], ["___ built this communal house? — The villagers did.", "Who"], ["___ ethnic group has this festival? — The Thai group.", "Which"], ["___ do people celebrate this festival? — Every spring.", "When"]],
        [["___ is the communal house used for? — Meetings and festivals.", "What"], ["___ do the villagers preserve their traditions? — To pass them on.", "Why"], ["___ does this traditional costume belong to? — The Hmong people.", "Whose"], ["___ is the village from the city? — About 20 kilometres.", "How far"], ["___ do people travel to the market? — By motorbike.", "How"]],
        [["Choose the correct question about a place.", "Where do the villagers hold the festival?"], ["Choose the correct question about a person.", "Who makes the traditional costumes?"], ["Choose the correct question about quantity.", "How many ethnic groups are there in Viet Nam?"], ["Choose the correct question about a reason.", "Why do people celebrate this event?"], ["Choose the correct question about a choice.", "Which instrument is used in the performance?"]]
      ]
    },
    {
      title: "Our customs and traditions",
      theory: "Từ vựng về phong tục và truyền thống. Dùng should/shouldn't để khuyên; have to/has to diễn tả nghĩa vụ. A/an/the được dùng tùy danh từ đã xác định hay chưa.",
      groups: [
        [["A traditional way of behaving in a community is a ___.", "custom"], ["An old belief or practice passed down through generations is a ___.", "tradition"], ["A formal event with special actions is a ___.", "ceremony"], ["A respectful action such as bowing is a ___.", "gesture"], ["The person who leads a ceremony may be an ___.", "officiant"]],
        [["You ___ take off your shoes before entering this house.", "should"], ["Visitors ___ speak loudly during the ceremony.", "shouldn't"], ["Every guest ___ follow the host's instructions.", "has to"], ["The children ___ wear special clothes for the event.", "have to"], ["We should show respect ___ older people.", "to"]],
        [["You ___ ask before taking photographs at the ceremony.", "should"], ["People ___ arrive late for an important family event.", "shouldn't"], ["She ___ bring a gift when visiting the family.", "has to"], ["They ___ keep this custom alive.", "have to"], ["We use ___ traditional greeting to welcome guests.", "a"]],
        [["Choose the correct sentence about a custom.", "Visitors should respect local customs."], ["Choose the correct sentence with an obligation.", "He has to wear formal clothes at the ceremony."], ["Choose the correct sentence with a/an.", "They follow a tradition that is centuries old."], ["Choose the correct sentence with advice.", "You shouldn't interrupt the speaker."], ["Choose the correct sentence about traditions.", "Families often pass traditions on to their children."]]
      ]
    },
    {
      title: "Lifestyles",
      theory: "Từ vựng về lối sống và sinh hoạt hằng ngày. Hiện tại đơn nói về thói quen; hiện tại tiếp diễn nói về hành động đang diễn ra. Trạng từ tần suất thường đứng trước động từ thường và sau động từ be.",
      groups: [
        [["A balanced way of living is a healthy ___.", "lifestyle"], ["Doing physical activities to stay fit is ___.", "exercise"], ["Food that contains needed nutrients is ___ food.", "nutritious"], ["A person who gets enough rest is usually ___.", "energetic"], ["The regular time you go to bed is your bedtime ___.", "routine"]],
        [["She usually ___ breakfast at seven. (have)", "has"], ["They ___ (not / eat) fast food every day.", "do not eat"], ["Look! He ___ (prepare) a healthy meal.", "is preparing"], ["I ___ (do) yoga at the moment.", "am doing"], ["My brother ___ often late for school. (be)", "isn't"]],
        [["How often ___ you ___ (walk) to school?", "do / walk"], ["Listen! The children ___ (practise) in the hall.", "are practising"], ["My parents ___ (not / watch) TV now.", "aren't watching"], ["She ___ (drink) enough water every day.", "drinks"], ["We ___ (usually / have) dinner together.", "usually have"]],
        [["Choose the correct sentence about a routine.", "He usually goes for a walk after dinner."], ["Choose the correct sentence about now.", "They are preparing lunch at the moment."], ["Choose the correct sentence with frequency.", "I am often tired after a long day."], ["Choose the correct sentence about a healthy habit.", "She drinks water throughout the day."], ["Choose the correct present continuous sentence.", "Look! The dog is running in the garden."]]
      ]
    },
    {
      title: "Environmental protection",
      theory: "Từ vựng về môi trường và tái chế. Bị động hiện tại đơn có dạng am/is/are + past participle; dùng khi muốn nhấn mạnh đối tượng chịu tác động. Dùng fewer với danh từ đếm được và less với danh từ không đếm được.",
      groups: [
        [["Using an item again instead of throwing it away is to ___.", "reuse"], ["Turning waste into new products is to ___.", "recycle"], ["The natural world around us is the ___.", "environment"], ["A material that breaks down naturally is ___.", "biodegradable"], ["Smoke and harmful substances in the air cause air ___.", "pollution"]],
        [["Paper ___ from wood. (make)", "is made"], ["Plastic bottles ___ in this programme. (collect)", "are collected"], ["The rubbish ___ every morning. (remove)", "is removed"], ["Trees ___ in the park each year. (plant)", "are planted"], ["Glass ___ into new products. (recycle)", "is recycled"]],
        [["The school garden ___ by the students every week. (clean)", "is cleaned"], ["Reusable bags ___ in this shop. (sell)", "are sold"], ["Less plastic ___ when people reuse containers. (use)", "is used"], ["We should buy ___ disposable products.", "fewer"], ["Factories should produce ___ waste.", "less"]],
        [["Choose the correct present simple passive sentence.", "Old paper is recycled into new products."], ["Choose the correct sentence about pollution.", "Fewer cars can mean less air pollution."], ["Choose the correct passive sentence.", "The classroom is cleaned every afternoon."], ["Choose the correct sentence about the environment.", "Reusable bags are used instead of plastic ones."], ["Choose the correct passive sentence.", "Many trees are planted in the neighbourhood."]]
      ]
    },
    {
      title: "Shopping",
      theory: "Từ vựng về mua sắm. Dùng How much với danh từ không đếm được hoặc hỏi giá; How many với danh từ đếm được. Dùng too much/too many để nói quá nhiều và enough để nói đủ.",
      groups: [
        [["A place where people buy food and daily goods is a ___.", "supermarket"], ["A piece of paper showing what you paid for is a ___.", "receipt"], ["A person who buys goods is a ___.", "customer"], ["A special reduction in price is a ___.", "discount"], ["Money returned after paying too much is ___.", "change"]],
        [["___ apples do you need? — Six.", "How many"], ["___ is this jacket? — It is 40 dollars.", "How much"], ["There is ___ milk in the fridge; we need to buy some.", "not enough"], ["We bought ___ oranges for the party.", "too many"], ["There is ___ sugar in this drink.", "too much"]],
        [["This bag is ___ expensive for me to buy.", "too"], ["We have ___ chairs for all the guests.", "enough"], ["Could I have ___ information about the sale?", "some"], ["There aren't ___ eggs to make the cake.", "enough"], ["How ___ rice should I cook for four people?", "much"]],
        [["Choose the correct question about price.", "How much is this pair of shoes?"], ["Choose the correct question about quantity.", "How many bottles of water do we need?"], ["Choose the correct sentence with enough.", "There is enough food for everyone."], ["Choose the correct sentence with too many.", "There are too many people in the queue."], ["Choose the correct sentence with too much.", "This soup has too much salt."]]
      ]
    },
    {
      title: "Natural disasters",
      theory: "Từ vựng về thiên tai và ứng phó khẩn cấp. Dùng quá khứ tiếp diễn cho hành động đang xảy ra tại một thời điểm trong quá khứ; when thường nối hành động ngắn xen vào hành động đang diễn ra.",
      groups: [
        [["A sudden shaking of the ground is an ___.", "earthquake"], ["A very large amount of water covering land is a ___.", "flood"], ["A long period with little rain is a ___.", "drought"], ["A violent storm with very strong winds is a ___.", "typhoon"], ["A mass of snow moving quickly down a mountain is an ___.", "avalanche"]],
        [["At 8 p.m. yesterday, we ___ the news. (watch)", "were watching"], ["She ___ home when the storm began. (walk)", "was walking"], ["They ___ (not / sleep) when the alarm rang.", "weren't sleeping"], ["What ___ you ___ when the lights went out?", "were / doing"], ["The flood ___ while people were evacuating. (rise)", "was rising"]],
        [["While I ___ (wait) for the bus, I heard the warning.", "was waiting"], ["The family ___ (cook) when the earthquake started.", "were cooking"], ["It ___ (rain) heavily at midnight.", "was raining"], ["The children ___ (play) outside when their parents called them in.", "were playing"], ["We ___ (drive) home when we saw the flooded road.", "were driving"]],
        [["Choose the correct past continuous sentence.", "They were listening to the radio when the storm hit."], ["Choose the correct sentence with while.", "While Mai was sleeping, the rain started."], ["Choose the correct question about a past action.", "What were you doing at nine last night?"], ["Choose the correct sentence about a disaster.", "The river was rising when the villagers left."], ["Choose the correct sentence with a short interrupting action.", "I was reading when the power went out."]]
      ]
    },
    {
      title: "Communication in the future",
      theory: "Từ vựng về phương tiện giao tiếp. Dùng will/might + động từ nguyên mẫu để dự đoán; câu hỏi đuôi lặp lại trợ động từ và đại từ phù hợp với mệnh đề chính.",
      groups: [
        [["A short written message sent by phone is a ___.", "text message"], ["A meeting held online is a video ___.", "conference"], ["A device used to speak to someone far away is a ___.", "smartphone"], ["A system that connects computers worldwide is the ___.", "Internet"], ["A message sent electronically is an ___.", "email"]],
        [["People ___ use more video calls in the future.", "will"], ["We ___ communicate by hologram one day, but it is uncertain.", "might"], ["She ___ come to the online meeting tomorrow.", "will"], ["They ___ travel to work; they can work online instead.", "won't"], ["You will join the call, ___?", "won't you"]],
        [["He might ___ a message later. (send)", "send"], ["They won't ___ paper letters as often. (write)", "write"], ["Lan will be online tonight, ___?", "won't she"], ["Your friends might ___ the new app. (use)", "use"], ["We will have faster connections, ___?", "won't we"]],
        [["Choose the correct prediction.", "People will use more online services in the future."], ["Choose the correct sentence with might.", "We might communicate through smart devices."], ["Choose the correct question tag.", "They will join us, won't they?"], ["Choose the correct sentence with will.", "She will send the link this evening."], ["Choose the correct sentence with a modal.", "He might use a translation app on his trip."]]
      ]
    },
    {
      title: "Science and technology",
      theory: "Từ vựng về phát minh và công nghệ. Hiện tại hoàn thành có dạng have/has + past participle; dùng since với mốc thời gian và for với khoảng thời gian.",
      groups: [
        [["A new machine or device is an ___.", "invention"], ["A person who creates something new is an ___.", "inventor"], ["A machine that can carry out tasks automatically is a ___.", "robot"], ["The practical use of scientific knowledge is ___.", "technology"], ["A device that measures time is a ___.", "clock"]],
        [["She ___ (use) this app for two years.", "has used"], ["They ___ already ___ (finish) the experiment.", "have / finished"], ["I ___ never ___ (see) a 3D printer before.", "have / seen"], ["He ___ (not / try) the new device yet.", "hasn't tried"], ["___ you ever ___ (operate) a robot?", "Have / operated"]],
        [["We have studied robotics ___ September.", "since"], ["The scientist has worked here ___ ten years.", "for"], ["The team ___ (just / invent) a useful tool.", "has just invented"], ["My parents ___ (not / buy) a smart speaker yet.", "haven't bought"], ["How long ___ she ___ (have) this tablet?", "has / had"]],
        [["Choose the correct present perfect sentence.", "They have developed a new solar-powered device."], ["Choose the correct sentence with since.", "He has worked in the laboratory since 2022."], ["Choose the correct question about experience.", "Have you ever used a 3D printer?"], ["Choose the correct sentence with yet.", "The robot hasn't finished the task yet."], ["Choose the correct sentence with for.", "We have had this computer for five years."]]
      ]
    },
    {
      title: "Life on other planets",
      theory: "Từ vựng về vũ trụ và sự sống ngoài Trái Đất. Dùng may/might + động từ nguyên mẫu để diễn tả khả năng; dùng if + hiện tại đơn, will + động từ nguyên mẫu cho điều kiện có thể xảy ra.",
      groups: [
        [["A large natural object that moves around a star is a ___.", "planet"], ["The star at the centre of our solar system is the ___.", "Sun"], ["A person trained to travel in space is an ___.", "astronaut"], ["The natural object that orbits Earth is the ___.", "Moon"], ["A vehicle designed for travel in space is a ___.", "spacecraft"]],
        [["There ___ be life on other planets, but we are not sure.", "might"], ["If water ___ on the planet, scientists will study it.", "exists"], ["An astronaut ___ travel to Mars one day.", "may"], ["If people find life, they ___ learn more about it.", "will"], ["The planet ___ have an atmosphere like Earth's.", "might"]],
        [["If the spacecraft ___ (arrive) safely, it will send a signal.", "arrives"], ["Scientists may ___ (discover) new information.", "discover"], ["If we find water, we ___ (look) for signs of life.", "will look"], ["There might ___ (be) tiny organisms on the planet.", "be"], ["If the mission succeeds, it ___ (provide) useful data.", "will provide"]],
        [["Choose the correct sentence about possibility.", "There may be water beneath the planet's surface."], ["Choose the correct first conditional sentence.", "If the spacecraft lands safely, it will send data."], ["Choose the correct sentence with might.", "Scientists might discover a new planet."], ["Choose the correct first conditional sentence.", "If we find evidence, we will study it carefully."], ["Choose the correct sentence about space.", "An astronaut may travel farther into space in the future."]]
      ]
    }
  ];

  function makeQuestion(unitIndex, groups, index) {
    const stage = Math.floor(index / 5);
    const itemIndex = index % 5;
    const [prompt, correct] = groups[stage][itemIndex];
    const allAnswers = groups[stage].map((item) => item[1]);
    const distractors = stage === 3
      ? commonWrongSentences
      : allAnswers.filter((answer, answerIndex) => answerIndex !== itemIndex);
    const uniqueDistractors = [...new Set(distractors)].filter((answer) => answer !== correct).slice(0, 3);
    if (uniqueDistractors.length !== 3) {
      throw new Error(`Lựa chọn không hợp lệ: e8-u${unitIndex + 1}-q${index + 1}`);
    }
    const answerIndex = index % 4;
    const options = uniqueDistractors.slice();
    options.splice(answerIndex, 0, correct);
    return q(
      `e8-u${String(unitIndex + 1).padStart(2, "0")}-q${String(index + 1).padStart(2, "0")}`,
      levels[index],
      prompt,
      options,
      answerIndex,
      "Chọn từ/cấu trúc phù hợp với ngữ cảnh; xem phần lý thuyết của Unit để ôn quy tắc."
    );
  }

  const lessons = curriculum.map((unit, unitIndex) => ({
    id: `tienganh8-unit-${unitIndex + 1}`,
    title: `Unit ${unitIndex + 1}: ${unit.title}`,
    theory: unit.theory,
    exercises: Array.from({ length: 20 }, (_, index) =>
      makeQuestion(unitIndex, unit.groups, index)
    )
  }));
  const course = {
    title: "Tiếng Anh 8 · Global Success (Kết nối tri thức)",
    lessons,
    exams: [
      { id: "e8-15p", type: "15p", title: "15-minute test · English 8", duration: 15, questionIds: ["e8-u01-q01", "e8-u04-q02", "e8-u06-q03", "e8-u08-q04", "e8-u11-q05"], rubric: "Each correct answer earns 2 points; total 10 points." },
      { id: "e8-giuaki", type: "giuaki", title: "Mid-term test · English 8", duration: 45, questionIds: ["e8-u02-q11", "e8-u05-q12", "e8-u07-q13", "e8-u09-q14", "e8-u12-q15"], rubric: "Each correct answer earns 2 points; total 10 points." },
      { id: "e8-cuoiki", type: "cuoiki", title: "End-of-term test · English 8", duration: 60, questionIds: ["e8-u03-q16", "e8-u06-q17", "e8-u08-q18", "e8-u10-q19", "e8-u12-q20"], rubric: "Each correct answer earns 2 points; total 10 points. Review the explanation after submitting." }
    ]
  };
  register(8, "tienganh", course);
})();
