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
      title: "Local community",
      theory: "Từ vựng về làng nghề, sản phẩm thủ công và cộng đồng địa phương. Dùng hiện tại hoàn thành với since/for để nói về việc bắt đầu trong quá khứ và còn tiếp diễn; dùng mệnh đề quan hệ để bổ nghĩa danh từ.",
      groups: [
        [["A place where people make goods by hand is a craft ___.", "village"], ["A person who makes things by hand is an ___.", "artisan"], ["An object made by hand is a ___ product.", "craft"], ["A traditional skill passed through generations is a ___.", "trade"], ["Someone who lives in a particular area is a ___.", "resident"]],
        [["They ___ in this village since 2018.", "have lived"], ["The artisan ___ these baskets is my uncle.", "who makes"], ["We have worked here ___ six years.", "for"], ["The shop ___ sells pottery is near the river.", "which"], ["She ___ (not / visit) the craft fair yet.", "hasn't visited"]],
        [["This is the workshop ___ my father makes furniture.", "where"], ["The community ___ (organise) the fair every year.", "organises"], ["The family has made pottery ___ many generations.", "for"], ["The woman ___ works at the co-operative is an artisan.", "who"], ["They ___ (preserve) this craft since the village was founded.", "have preserved"]],
        [["Choose the correct present perfect sentence.", "The craft village has attracted visitors for many years."], ["Choose the correct relative clause for a person.", "The artisan who designed the bowl lives nearby."], ["Choose the correct sentence with since.", "She has worked at the workshop since 2020."], ["Choose the correct relative clause for a place.", "This is the market where local people sell their products."], ["Choose the correct present perfect sentence.", "They have preserved the traditional weaving technique."]]
      ]
    },
    {
      title: "City life",
      theory: "Từ vựng về đô thị và nhịp sống thành phố. Dùng tính từ so sánh hơn với than; cấu trúc the more..., the more... diễn tả hai thay đổi đi cùng nhau. Could/should được dùng để nói khả năng hoặc lời khuyên.",
      groups: [
        [["A place where buses and trains arrive is a ___.", "station"], ["The number of people living in an area is its ___.", "population"], ["A road for pedestrians in a shopping area is a ___.", "walkway"], ["A city area with many offices is a business ___.", "district"], ["Heavy traffic means the roads are ___.", "congested"]],
        [["The city centre is ___ (busy) than the suburbs.", "busier"], ["This is ___ (convenient) way to get around.", "the most convenient"], ["The more people move here, ___ the traffic becomes.", "the heavier"], ["There is ___ noise in the city than in the countryside.", "more"], ["You ___ use public transport to avoid traffic.", "should"]],
        [["The new shopping centre is ___ than the old one. (modern)", "more modern"], ["The ___ the road gets, the slower the traffic moves. (crowded)", "more crowded"], ["This neighbourhood is ___ (good) connected to the metro.", "better"], ["We ___ take the underground; it is faster.", "could"], ["The city has ___ parks than it had ten years ago.", "more"]],
        [["Choose the correct comparison about a city.", "The metro is faster than travelling by car at rush hour."], ["Choose the correct advice for city traffic.", "People should use public transport more often."], ["Choose the correct sentence with the more..., the more... pattern.", "The more crowded the area is, the noisier it becomes."], ["Choose the correct sentence about city life.", "This district is more convenient than the one across town."], ["Choose the correct comparative sentence.", "The streets are busier during the morning rush hour."]]
      ]
    },
    {
      title: "Healthy living for teens",
      theory: "Từ vựng về sức khỏe thể chất và tinh thần. Dùng should/ought to để khuyên; dùng câu điều kiện loại 1 với If + hiện tại đơn, will + động từ nguyên mẫu để nói kết quả có thể xảy ra.",
      groups: [
        [["A strong feeling of worry is ___.", "anxiety"], ["A person trained to care for patients is a ___.", "doctor"], ["Food that is good for your body is a healthy ___.", "diet"], ["A short period of rest is a ___.", "break"], ["Regular physical activity is ___.", "exercise"]],
        [["You ___ talk to someone if you feel anxious.", "should"], ["If you ___ enough water, you will feel better.", "drink"], ["Students ought ___ take regular breaks.", "to"], ["If she sleeps early, she ___ have more energy.", "will"], ["You ___ eat too much sugary food.", "shouldn't"]],
        [["If teens exercise regularly, they ___ (be) healthier.", "will be"], ["He should ___ (ask) for help when he feels stressed.", "ask"], ["If you don't rest, you ___ (feel) tired tomorrow.", "will feel"], ["They ought ___ (spend) less time on screens before bed.", "to spend"], ["If Mai ___ (eat) a balanced diet, she will stay healthy.", "eats"]],
        [["Choose the correct first conditional sentence.", "If you go to bed earlier, you will feel less tired."], ["Choose the best advice for a stressed friend.", "You should talk to someone you trust."], ["Choose the correct sentence with ought to.", "Teenagers ought to take care of their mental health."], ["Choose the correct first conditional sentence.", "If he exercises regularly, he will become fitter."], ["Choose the correct sentence about healthy habits.", "You shouldn't skip breakfast before school."]]
      ]
    },
    {
      title: "Remembering the past",
      theory: "Từ vựng về ký ức và cuộc sống trước đây. Used to + động từ nguyên mẫu diễn tả thói quen hoặc trạng thái trong quá khứ không còn đúng ở hiện tại; dùng quá khứ đơn cho sự việc đã kết thúc.",
      groups: [
        [["A thing that helps you remember the past is a ___.", "memory"], ["A picture taken many years ago is an old ___.", "photograph"], ["A person who tells stories about the past is a ___.", "storyteller"], ["An object kept because it is important is a ___.", "keepsake"], ["A way of life in earlier times is a past ___.", "lifestyle"]],
        [["People ___ (use) to travel by horse and cart.", "used"], ["My grandmother ___ (not / use) to have a smartphone.", "didn't use"], ["___ your family use to live in this house?", "Did"], ["We ___ (visit) our grandparents last weekend.", "visited"], ["There ___ (be) a small shop here years ago.", "was"]],
        [["Children used to ___ (play) outside after school.", "play"], ["He ___ (not / watch) television when he was young.", "didn't watch"], ["___ people use to send letters more often?", "Did"], ["My parents ___ (move) to this town in 1998.", "moved"], ["We ___ (see) an old photograph yesterday.", "saw"]],
        [["Choose the correct sentence with used to.", "People used to listen to the radio for news."], ["Choose the correct negative form.", "She didn't use to travel by plane."], ["Choose the correct question about a past habit.", "Did your family use to grow vegetables?"], ["Choose the correct past simple sentence.", "My grandfather worked in the village shop."], ["Choose the correct sentence about a past state.", "There used to be a cinema on this street."]]
      ]
    },
    {
      title: "Our experiences",
      theory: "Từ vựng về trải nghiệm và hoạt động. Hiện tại hoàn thành dùng have/has + past participle; ever/never thường nói về trải nghiệm, already/yet diễn tả việc đã hoặc chưa hoàn tất.",
      groups: [
        [["An activity you have done is an ___.", "experience"], ["A long trip to a place is a ___.", "journey"], ["A place you go to see is a ___.", "destination"], ["Something exciting or unusual is an ___.", "adventure"], ["A person who travels to new places is a ___.", "traveller"]],
        [["Have you ever ___ (try) rock climbing?", "tried"], ["She has never ___ (see) snow.", "seen"], ["They have ___ finished their project.", "already"], ["I haven't visited that museum ___.", "yet"], ["He ___ (have) many interesting experiences.", "has had"]],
        [["We have ___ (just / arrive) at the campsite.", "just arrived"], ["___ you ever ___ (ride) a horse?", "Have / ridden"], ["My sister ___ (not / fly) in a plane before.", "hasn't flown"], ["They have lived abroad ___ 2022.", "since"], ["I have known him ___ a long time.", "for"]],
        [["Choose the correct present perfect question.", "Have you ever visited another country?"], ["Choose the correct sentence with never.", "He has never eaten sushi before."], ["Choose the correct sentence with yet.", "We haven't booked the tickets yet."], ["Choose the correct sentence with for.", "She has studied English for eight years."], ["Choose the correct present perfect sentence.", "They have just returned from their journey."]]
      ]
    },
    {
      title: "Vietnamese lifestyles: then and now",
      theory: "Từ vựng về sinh hoạt, nhà ở và phương tiện qua các thời kỳ. Used to + động từ nguyên mẫu nói về thói quen hoặc tình trạng quá khứ; so sánh để mô tả thay đổi giữa xưa và nay.",
      groups: [
        [["A traditional form of transport pulled by a horse is a ___.", "horse-drawn cart"], ["A house in the countryside with a garden is a ___.", "farmhouse"], ["A machine used to make cloth by hand is a ___.", "loom"], ["A small boat used on a river is a ___.", "rowboat"], ["A place where people grow crops is a ___.", "field"]],
        [["People ___ (use) to cook over a wood fire.", "used"], ["Families ___ (not / use) to own many electrical devices.", "didn't use"], ["Life is ___ (convenient) now than it was in the past.", "more convenient"], ["People used to travel ___ foot in the village.", "on"], ["Homes are ___ (comfortable) than they used to be.", "more comfortable"]],
        [["My grandfather ___ (walk) to school when he was young.", "used to walk"], ["There ___ (be) fewer cars on the roads in the past.", "used to be"], ["People use ___ (communicate) online nowadays.", "to communicate"], ["The village is ___ (busy) than it was twenty years ago.", "busier"], ["Families ___ (grow) their own vegetables in the past.", "used to grow"]],
        [["Choose the correct sentence about the past.", "People used to carry water from the well."], ["Choose the correct sentence comparing lifestyles.", "Life is more convenient now than it was in the past."], ["Choose the correct sentence with used to.", "My parents used to travel to school by bicycle."], ["Choose the correct sentence about change.", "Many homes have more modern facilities today."], ["Choose the correct sentence with a past habit.", "People didn't use to shop online."]]
      ]
    },
    {
      title: "Natural wonders of Viet Nam",
      theory: "Từ vựng về cảnh quan thiên nhiên. Dùng the với một số địa danh và vật thể duy nhất; dùng mệnh đề quan hệ who cho người, which cho vật và where cho nơi chốn.",
      groups: [
        [["A large natural opening in a hillside is a ___.", "cave"], ["A high area of land with steep sides is a ___.", "mountain"], ["A stream of water falling from a height is a ___.", "waterfall"], ["A piece of land surrounded by water is an ___.", "island"], ["A large area covered with trees is a ___.", "forest"]],
        [["Ha Long Bay is one of ___ most famous places in Viet Nam.", "the"], ["This is the cave ___ many visitors explore.", "which"], ["The guide ___ showed us the island was friendly.", "who"], ["This is the village ___ the festival takes place.", "where"], ["We visited ___ Phong Nha Cave last summer.", "no article"]],
        [["The mountain ___ is covered in cloud looks beautiful.", "which"], ["The town ___ I grew up is near the coast.", "where"], ["The woman ___ leads the tour is a local guide.", "who"], ["We crossed ___ Mekong River by boat.", "the"], ["They visited ___ beautiful island in the bay.", "a"]],
        [["Choose the correct relative clause for a place.", "This is the island where many rare birds live."], ["Choose the correct article.", "The Mekong River flows through several countries."], ["Choose the correct relative clause for a person.", "The guide who led our tour was very knowledgeable."], ["Choose the correct sentence about a natural wonder.", "Phong Nha Cave is a popular destination."], ["Choose the correct relative clause for a thing.", "The waterfall which we visited was spectacular."]]
      ]
    },
    {
      title: "Tourism",
      theory: "Từ vựng về du lịch có trách nhiệm và dịch vụ. Động từ theo sau bởi to-infinitive hoặc V-ing tùy động từ; dùng câu điều kiện loại 1 để nói về kết quả có thể xảy ra.",
      groups: [
        [["A person who visits places for pleasure is a ___.", "tourist"], ["A place to stay during a trip is accommodation or a ___.", "hotel"], ["A person who leads visitors is a tour ___.", "guide"], ["A planned visit to a place is an ___.", "excursion"], ["A trip that includes walking in nature is a ___.", "hike"]],
        [["Visitors should avoid ___ (leave) rubbish behind.", "leaving"], ["We decided ___ (visit) the local museum.", "to visit"], ["They enjoy ___ (explore) small villages.", "exploring"], ["If tourists respect local customs, they ___ (have) a better experience.", "will have"], ["She hopes ___ (travel) around Viet Nam.", "to travel"]],
        [["If we ___ (book) early, we will get a better price.", "book"], ["He suggested ___ (take) the train to the coast.", "taking"], ["They plan ___ (stay) in a family-run hotel.", "to stay"], ["If visitors ___ (follow) the rules, they will protect the site.", "follow"], ["I want ___ (learn) about the local culture.", "to learn"]],
        [["Choose the correct sentence about responsible tourism.", "Visitors should avoid leaving litter at the beach."], ["Choose the correct first conditional sentence.", "If we travel by train, we will reduce our emissions."], ["Choose the correct verb pattern.", "They decided to visit the ancient town."], ["Choose the correct sentence about a preference.", "She enjoys exploring local markets."], ["Choose the correct first conditional sentence.", "If tourists respect local customs, they will learn more."]]
      ]
    },
    {
      title: "World Englishes",
      theory: "Từ vựng về tiếng Anh trên thế giới. Câu tường thuật thường lùi thì khi động từ tường thuật ở quá khứ; câu hỏi gián tiếp dùng trật tự chủ ngữ + động từ, không đảo trợ động từ.",
      groups: [
        [["A person who speaks two languages is ___.", "bilingual"], ["A person's first language is their ___ language.", "native"], ["A difference in pronunciation is an ___.", "accent"], ["A word with the same meaning in another language is a ___.", "translation"], ["A person who speaks a language fluently is a fluent ___.", "speaker"]],
        [["“I speak English,” he said. → He said he ___ English.", "spoke"], ["“We are studying,” they said. → They said they ___ studying.", "were"], ["“I have finished,” Lan said. → Lan said she ___ finished.", "had"], ["Could you tell me where the library ___?", "is"], ["Do you know what time the lesson ___?", "starts"]],
        [["“I can help,” she said. → She said she ___ help.", "could"], ["“We will come,” they said. → They said they ___ come.", "would"], ["Could you tell me how much the ticket ___?", "costs"], ["He asked me if I ___ English.", "liked"], ["Do you know where they ___?", "live"]],
        [["Choose the correct reported statement.", "Mai said that she was learning English."], ["Choose the correct indirect question.", "Could you tell me where the bus station is?"], ["Choose the correct reported statement.", "They said they had visited London."], ["Choose the correct indirect question.", "Do you know when the museum opens?"], ["Choose the correct reported statement.", "He said that he could speak three languages."]]
      ]
    },
    {
      title: "Planet Earth",
      theory: "Từ vựng về môi trường và khí hậu. Mệnh đề quan hệ xác định dùng who/which/that; câu điều kiện loại 1 dùng If + hiện tại đơn, will + động từ nguyên mẫu để nói về hậu quả có thể xảy ra.",
      groups: [
        [["A long period without enough rain is a ___.", "drought"], ["The gradual rise in Earth's temperature is global ___.", "warming"], ["The variety of plants and animals in an area is ___.", "biodiversity"], ["A substance that makes air, water or soil dirty is a ___.", "pollutant"], ["The cutting down of many trees is ___.", "deforestation"]],
        [["If we ___ (recycle) more, we will reduce waste.", "recycle"], ["Animals ___ lose their habitats if forests disappear.", "will"], ["The trees ___ absorb carbon dioxide are important.", "that"], ["If the temperature rises, sea levels ___ (increase).", "will increase"], ["People ___ protect species that are in danger.", "should"]],
        [["If factories ___ (use) cleaner energy, air quality will improve.", "use"], ["The river ___ runs through the town is polluted.", "which"], ["If people waste less water, they ___ (help) the environment.", "will help"], ["A person ___ protects wildlife helps biodiversity.", "who"], ["If we ___ (not / act), some species will disappear.", "don't act"]],
        [["Choose the correct first conditional sentence.", "If people plant more trees, they will help protect the climate."], ["Choose the correct relative clause for an animal.", "The animals that live here need a safe habitat."], ["Choose the correct sentence about the planet.", "If we reduce waste, we will use fewer resources."], ["Choose the correct relative clause for a person.", "The scientist who studies the forest shared her findings."], ["Choose the correct first conditional sentence.", "If we don't protect the oceans, more species will be at risk."]]
      ]
    },
    {
      title: "Electronic devices",
      theory: "Từ vựng về thiết bị điện tử. Câu bị động có dạng be + past participle; chọn dạng be phù hợp với thì và chủ ngữ. Dùng hiện tại đơn bị động cho quy trình hoặc sự thật chung.",
      groups: [
        [["A small computer you can carry is a ___.", "laptop"], ["A device with a touch screen used as a phone is a ___.", "smartphone"], ["A machine that prints documents is a ___.", "printer"], ["A small device that stores digital files is a ___.", "USB drive"], ["The part of a computer that shows information is the ___.", "screen"]],
        [["The photos ___ (store) in the cloud.", "are stored"], ["This device ___ (design) for students.", "is designed"], ["The laptop ___ (repair) yesterday.", "was repaired"], ["The instructions ___ (write) in English.", "are written"], ["The new app ___ (download) by millions of users last year.", "was downloaded"]],
        [["The battery ___ (charge) every night.", "is charged"], ["These computers ___ (use) in the library.", "are used"], ["The broken screen ___ (replace) last week.", "was replaced"], ["Digital files ___ (save) automatically.", "are saved"], ["The first version of the device ___ (make) in 2015.", "was made"]],
        [["Choose the correct present simple passive sentence.", "The information is displayed on the screen."], ["Choose the correct past simple passive sentence.", "The printer was repaired yesterday."], ["Choose the correct passive sentence.", "These devices are used by many students."], ["Choose the correct passive sentence about an app.", "The app was downloaded last night."], ["Choose the correct passive sentence.", "Files are saved automatically on this computer."]]
      ]
    },
    {
      title: "Career choices",
      theory: "Từ vựng về nghề nghiệp và định hướng tương lai. Dùng will/be going to cho dự định hoặc dự đoán; câu điều kiện loại 1 diễn tả khả năng tương lai. Dùng want/hope/plan + to-infinitive.",
      groups: [
        [["A person who designs buildings is an ___.", "architect"], ["A person who treats sick animals is a ___.", "vet"], ["A person who writes computer programmes is a ___.", "programmer"], ["A person who teaches students is a ___.", "teacher"], ["A person who studies and treats teeth is a ___.", "dentist"]],
        [["She hopes ___ (become) a doctor.", "to become"], ["They are going ___ study engineering.", "to"], ["I think robots ___ help people in many jobs.", "will"], ["If he studies hard, he ___ (pass) the entrance exam.", "will pass"], ["We plan ___ (visit) the career fair.", "to visit"]],
        [["My brother is going to ___ (apply) for a college course.", "apply"], ["If I ___ (choose) this career, I will need more training.", "choose"], ["She wants ___ (work) with children.", "to work"], ["I think people ___ (use) more technology at work in the future.", "will use"], ["If you ask a career adviser, they ___ (give) you useful information.", "will give"]],
        [["Choose the correct sentence about a career plan.", "She is going to study medicine at university."], ["Choose the correct first conditional sentence.", "If he gets the job, he will move to the city."], ["Choose the correct verb pattern.", "They hope to become engineers."], ["Choose the correct prediction.", "People will need new skills in the future."], ["Choose the correct sentence about a plan.", "I plan to attend the career fair next month."]]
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
      throw new Error(`Lựa chọn không hợp lệ: e9-u${unitIndex + 1}-q${index + 1}`);
    }
    const answerIndex = index % 4;
    const options = uniqueDistractors.slice();
    options.splice(answerIndex, 0, correct);
    return q(
      `e9-u${String(unitIndex + 1).padStart(2, "0")}-q${String(index + 1).padStart(2, "0")}`,
      levels[index],
      prompt,
      options,
      answerIndex,
      "Chọn từ/cấu trúc phù hợp với ngữ cảnh; xem phần lý thuyết của Unit để ôn quy tắc."
    );
  }

  const lessons = curriculum.map((unit, unitIndex) => ({
    id: `tienganh9-unit-${unitIndex + 1}`,
    title: `Unit ${unitIndex + 1}: ${unit.title}`,
    theory: unit.theory,
    exercises: Array.from({ length: 20 }, (_, index) =>
      makeQuestion(unitIndex, unit.groups, index)
    )
  }));
  const course = {
    title: "Tiếng Anh 9 · Global Success (Kết nối tri thức)",
    lessons,
    exams: [
      { id: "e9-15p", type: "15p", title: "15-minute test · English 9", duration: 15, questionIds: ["e9-u01-q01", "e9-u04-q02", "e9-u06-q03", "e9-u08-q04", "e9-u11-q05"], rubric: "Each correct answer earns 2 points; total 10 points." },
      { id: "e9-giuaki", type: "giuaki", title: "Mid-term test · English 9", duration: 45, questionIds: ["e9-u02-q11", "e9-u05-q12", "e9-u07-q13", "e9-u09-q14", "e9-u12-q15"], rubric: "Each correct answer earns 2 points; total 10 points." },
      { id: "e9-cuoiki", type: "cuoiki", title: "End-of-term test · English 9", duration: 60, questionIds: ["e9-u03-q16", "e9-u06-q17", "e9-u08-q18", "e9-u10-q19", "e9-u12-q20"], rubric: "Each correct answer earns 2 points; total 10 points. Review the explanation after submitting." }
    ]
  };
  register(9, "tienganh", course);
})();
