/* 莓果岛 — 英文词典（中文原文 → English）。结构见 lang.js 顶部说明。
   exact：去掉 emoji、按 emoji 切开并去掉两端空白后的每一段中文 → 英文。
   pat：  [正则源码, 替换]，按顺序匹配整段；$1..$9 会被递归翻译后再填进去。
   越具体的规则越要放在前面；最后几条是通用的拆分规则（「A · B」「A、B」「名字 ×3」…）。 */
(function () {
  const BI = window.BI;
  const N = '(\\d[\\d,.]*)'; // 数字（可能带千分位）
  const pat = [];
  const P = (re, rep) => pat.push([re, rep]);
  // 单复数：数量是 1 时用 one，其余用 many（re 里用 # 代表数量）
  const PN = (re, one, many) => { P(re.replace('#', '1'), one); P(re.replace('#', N), many); };

  const exact = {
    /* ================= 通用 / HUD ================= */
    '莓果岛': 'Berry Isle',
    '莓币': 'Berry Coins',
    '互动': 'Interact', '使用': 'Use', '放下': 'Place',
    '背包': 'Bag', '手册': 'Journal', '回家': 'Home', '地图': 'Map', '设置': 'Settings',
    '清单': 'To-do', '空手': 'Bare hands',
    '材料齐了！去公告板建造': 'Materials ready! Build at the board',
    '今晚有狼': 'Wolves tonight',
    '春': 'Spring', '夏': 'Summer', '秋': 'Fall', '冬': 'Winter',
    '春夏': 'Spring & Summer', '春秋': 'Spring & Fall', '春冬': 'Winter & Spring', '夏秋': 'Summer & Fall', '夏冬': 'Summer & Winter', '秋冬': 'Fall & Winter',
    '春夏秋': 'Spring–Fall', '春夏冬': 'Winter–Summer', '春秋冬': 'Fall–Spring', '夏秋冬': 'Summer–Winter',
    '全年': 'All year', '全天': 'All day', '只在雨天': 'Rain only',
    '空格': 'Space',
    '冲刺': 'Dash', '闪避！': 'Dodge!',
    '……终于靠岸了。岛上一个人也没有。': '…Finally, land. Not a soul on this island.',
    '天黑之前，找块平地把帐篷搭起来吧。': 'Find a flat spot and pitch the tent before dark.',
    '外星虫子爬出来了！': 'Alien bugs are crawling out!',
    '点右下的拳头揍它 · 「冲刺」键闪开': 'Tap the fist to punch · Dash to dodge',
    'J / 空格 揍它 · Shift 冲刺闪开 · 按住蓄力': 'J / Space to punch · Shift to dash · Hold to charge',
    '打倒从坑里爬出来的外星虫！': 'Beat the alien bugs crawling out of the crater!',
    '靠近按行动键出拳，连按三下是旋风收尾；冲刺键能闪开它们的扑咬。': 'Get close and press Action to punch; the 3rd hit is a spin finisher. Dash to dodge their bites.',
    '（舱门“嗤”地一声弹开，一团绿色的小东西滚了出来，盯着满地虫壳看了半天。）': '(The hatch hisses open. A little green blob rolls out and stares at the bug shells everywhere.)',
    '咕噜！你空手就把它们打趴下了？！我叫奥比。飞船撞坏了……这个给你：万能手套！': 'Gurgle! You beat them bare-handed?! I\'m Obi. My ship crashed… here, take this: the Omni-Glove!',

    /* ================= 物品 ================= */
    // 工具
    '斧头': 'Axe', '铲子': 'Shovel', '钓竿': 'Fishing rod', '捕虫网': 'Bug net', '浇水壶': 'Watering can',
    '砍树得木材，敲石头得矿石。': 'Chop trees for wood; strike rocks for ore.',
    '翻土开垦、挖掘发光的地面、移栽花和树苗。': 'Till soil, dig up glowing spots, and move flowers and saplings.',
    '对着有鱼影的水面抛竿，浮标下沉时收竿！': 'Cast toward a fish shadow, then reel in when the bobber sinks!',
    '靠近虫子后挥网。': 'Get close to a bug, then swing.',
    '给作物浇水可以加速生长（每天一次）。': 'Water crops to speed up growth (once a day).',
    // 材料
    '木材': 'Wood', '石头': 'Stone', '铁矿': 'Iron ore', '金矿': 'Gold ore', '黏土': 'Clay', '杂草': 'Weeds',
    '鸡蛋': 'Egg', '羊毛': 'Wool', '牛奶': 'Milk', '饲料': 'Feed', '狼毛团': 'Wolf fur tuft', '铜锣': 'Gong', '蘑菇': 'Mushroom', '钱袋': 'Coin pouch',
    '结实的木头，手工的基础材料。': 'Sturdy wood. The basic material for crafting.',
    '从岩石上敲下来的。': 'Chipped off a rock.',
    '闪着暗光的矿石。': 'Ore with a dull gleam.',
    '非常稀有！': 'Extremely rare!',
    '可以烧成花瓶。': 'Can be fired into a vase.',
    '拔掉杂草，小岛更整洁。': 'Pull weeds to keep the island tidy.',
    '牧场里的小鸡下的蛋，还带着温度。': 'Laid by a chicken on the ranch. Still warm.',
    '蓬松的羊毛，绵羊每两天可以剪一次。': 'Fluffy wool. Sheep can be sheared every two days.',
    '新鲜的牛奶，每天都能挤一瓶。': 'Fresh milk. One bottle a day.',
    '倒进牧场的食槽里，一袋够 4 只动物吃一天。杂草和农作物也能当饲料。': 'Pour it into the ranch trough. One bag feeds 4 animals for a day. Weeds and crops work as feed, too.',
    '被赶跑的狼掉下来的毛，证明你守住了牧场。': 'Fur shed by a fleeing wolf. Proof that you defended the ranch.',
    '敲一下，方圆 6 格的狼和狐狸都会吓一大跳（要歇 8 秒才能再敲）。': 'One bang startles every wolf and fox within 6 tiles (8 sec rest between bangs).',
    '秋天长在树边的蘑菇。': 'A mushroom that grows by trees in fall.',
    '沉甸甸的！卖掉换莓币。': 'Nice and heavy! Sell it for coins.',
    // 水果 / 树
    '苹果': 'Apple', '橙子': 'Orange', '桃子': 'Peach', '梨': 'Pear', '樱桃': 'Cherry', '椰子': 'Coconut',
    '橡树苗': 'Oak sapling', '松树苗': 'Pine sapling',
    '脆甜多汁。可以种成苹果树。': 'Crisp, sweet and juicy. Plant it to grow an apple tree.',
    '酸酸甜甜。可以种成橙子树。': 'Sweet and tangy. Plant it to grow an orange tree.',
    '软软的，很香。可以种成桃树。': 'Soft and fragrant. Plant it to grow a peach tree.',
    '水分充足。可以种成梨树。': 'Bursting with juice. Plant it to grow a pear tree.',
    '一对一对的。可以种成樱桃树。': 'They come in pairs. Plant one to grow a cherry tree.',
    '只能种在沙滩上。': 'Can only be planted on the beach.',
    '种在草地上，3 天后长成大树。': 'Plant on grass. Grows into a big tree in 3 days.',
    '四季常青。': 'Green all year round.',
    '橡树': 'Oak tree', '松树': 'Pine tree', '苹果树': 'Apple tree', '橙子树': 'Orange tree', '桃树': 'Peach tree', '梨树': 'Pear tree', '樱桃树': 'Cherry tree', '椰子树': 'Coconut palm',
    // 贝壳 / 化石
    '海螺': 'Conch', '扇贝': 'Scallop', '海星': 'Starfish', '珊瑚': 'Coral', '珍珠贝': 'Pearl oyster',
    '贴在耳边能听到海浪声。': 'Hold it to your ear to hear the waves.',
    '沙滩上最常见的贝壳。': 'The most common shell on the beach.',
    '五个角的小星星。': 'A little five-pointed star.',
    '被海浪冲上岸的珊瑚枝。': 'A coral branch washed ashore.',
    '里面藏着一颗珍珠！': "There's a pearl hidden inside!",
    '三叶虫化石': 'Trilobite fossil', '菊石化石': 'Ammonite fossil', '琥珀': 'Amber', '恐龙牙化石': 'Dinosaur tooth', '恐龙蛋化石': 'Dinosaur egg', '暴龙头骨': 'T. rex skull',
    '几亿年前的小家伙。': 'A little critter from hundreds of millions of years ago.',
    '漂亮的螺旋纹。': 'A beautiful spiral pattern.',
    '凝固的远古树脂。': 'Hardened ancient tree resin.',
    '好大一颗牙！': 'What a huge tooth!',
    '不会孵出来的……大概。': "It won't hatch… probably.",
    '博物馆最想要的展品。': "The museum's most-wanted exhibit.",
    // 作物 / 花
    '芜菁': 'Turnip', '胡萝卜': 'Carrot', '番茄': 'Tomato', '玉米': 'Corn', '草莓': 'Strawberry', '南瓜': 'Pumpkin',
    '郁金香': 'Tulip', '玫瑰': 'Rose', '雏菊': 'Daisy', '三色堇': 'Pansy', '向日葵': 'Sunflower',
    '种在草地上的花，会吸引蝴蝶。': 'A flower to plant on grass. Attracts butterflies.',
    '永远朝着太阳。': 'Always faces the sun.',
    // 鱼
    '鲫鱼': 'Crucian carp', '鲈鱼': 'Bass', '泥鳅': 'Loach', '香鱼': 'Sweetfish', '虹鳟': 'Rainbow trout', '三文鱼': 'Salmon', '西太公鱼': 'Pond smelt', '黄金鳟': 'Golden trout',
    '鲤鱼': 'Carp', '锦鲤': 'Koi', '金鱼': 'Goldfish', '小龙虾': 'Crayfish', '青蛙': 'Frog', '鲶鱼': 'Catfish',
    '竹荚鱼': 'Horse mackerel', '比目鱼': 'Flounder', '红鲷鱼': 'Red snapper', '鱿鱼': 'Squid', '小丑鱼': 'Clownfish', '水母': 'Jellyfish', '海马': 'Seahorse', '河豚': 'Pufferfish',
    '灯笼鱼': 'Anglerfish', '翻车鱼': 'Sunfish', '金枪鱼': 'Tuna', '鲨鱼': 'Shark', '腔棘鱼': 'Coelacanth',
    '河流': 'River', '池塘': 'Pond', '大海': 'Sea',
    // 虫
    '菜粉蝶': 'Cabbage white', '黄蝶': 'Yellow butterfly', '凤蝶': 'Swallowtail', '帝王蝶': 'Monarch', '蓝闪蝶': 'Blue morpho', '飞蛾': 'Moth', '萤火虫': 'Firefly', '蜻蜓': 'Dragonfly', '蜜蜂': 'Honeybee',
    '瓢虫': 'Ladybug', '螳螂': 'Mantis', '蚱蜢': 'Grasshopper', '蟋蟀': 'Cricket', '蚂蚁': 'Ant', '蜗牛': 'Snail', '团子虫': 'Pill bug', '寄居蟹': 'Hermit crab',
    '蝉': 'Cicada', '天牛': 'Longhorn beetle', '独角仙': 'Rhino beetle', '锹形虫': 'Stag beetle', '彩虹锹形虫': 'Rainbow stag', '蓑衣虫': 'Bagworm',
    '空中飞舞': 'Flying', '花朵上': 'On flowers', '地面': 'On the ground', '沙滩': 'On the beach', '树干上': 'On tree trunks',
    // 家具
    '可以摆在家里或岛上的家具。': 'Furniture you can place at home or around the island.',
    '木椅': 'Wooden chair', '木桌': 'Wooden table', '小木床': 'Wooden bed', '书架': 'Bookshelf', '长椅': 'Bench', '木栅栏': 'Wooden fence', '路牌': 'Signpost', '圆凳': 'Stool',
    '衣柜': 'Wardrobe', '工作台': 'Workbench', '摆在家里就能随时做手工。': 'Keep one at home to craft anytime.',
    '篝火': 'Campfire', '石灯笼': 'Stone lantern', '水井': 'Well', '稻草人': 'Scarecrow', '炉灶': 'Stove', '小喷泉': 'Small fountain', '陶花瓶': 'Clay vase', '黄金雕像': 'Golden statue',
    '落地灯': 'Floor lamp', '电视机': 'TV', '冰箱': 'Fridge', '沙发': 'Sofa', '座钟': 'Mantel clock', '钢琴': 'Piano', '鱼缸': 'Fish tank', '收音机': 'Radio', '吉他': 'Guitar',
    '玩具熊': 'Teddy bear', '圆地毯': 'Round rug', '坐垫': 'Cushion', '仙人掌': 'Cactus', '地球仪': 'Globe', '书桌': 'Desk', '浴缸': 'Bathtub', '蘑菇灯': 'Mushroom lamp', '小帐篷': 'Small tent',
    '南瓜灯': 'Pumpkin lantern', '盆栽': 'Potted plant', '雪人': 'Snowman', '友谊奖杯': 'Friendship trophy', '和岛民成为挚友的证明。': 'Proof that you became best friends with an islander.',
    // 墙纸 / 地板
    '米白墙纸': 'Cream wallpaper', '蓝条纹墙纸': 'Blue-stripe wallpaper', '粉色波点墙纸': 'Pink polka-dot wallpaper', '木板墙': 'Wood-panel wall', '森林绿墙纸': 'Forest-green wallpaper', '星空墙纸': 'Starry-sky wallpaper',
    '原木地板': 'Plain wood floor', '榻榻米': 'Tatami floor', '格子地砖': 'Checkered tiles', '石板地': 'Flagstone floor', '粉色地毯': 'Pink carpet', '草皮地板': 'Turf floor',
    '在自己家里使用，换一种墙纸。': 'Use inside your home to change the wallpaper.',
    '在自己家里使用，换一种地板。': 'Use inside your home to change the flooring.',

    /* ================= 居民 ================= */
    '团子': 'Dango', '阿墨': 'Amo', '栗子': 'Nutmeg', '波波': 'Bobo', '老熊': 'Bruin', '小雪': 'Snowy',
    '卡皮': 'Kapi', '卡皮老板': 'Shopkeeper Kapi', '鹿博士': 'Dr. Antler', '阿旺': 'Lucky',
    '认识': 'Acquaintance', '朋友': 'Friend', '好朋友': 'Good friend', '挚友': 'Best friend',
    '岛民': 'Islander',
    // 团子（兔子，元气满满）
    '哇！是你呀！今天也元气满满吗？': "Wow, it's you! Full of energy again today?",
    '嘿嘿，我正想找人说话呢！': 'Hee hee, I was just hoping for someone to talk to!',
    '你来啦你来啦！': 'You came, you came!',
    '我今天蹦了一百下，腿都酸了。': 'I hopped a hundred times today. My legs are jelly.',
    '听说把水果种进土里，过几天就会长出一整棵树！太神奇了吧！': "I heard that if you plant a fruit in the ground, a whole tree grows in a few days! Isn't that amazing?!",
    '广场的公告板你看了吗？我每天都去看。': 'Have you seen the notice board in the plaza? I check it every day.',
    '我最喜欢花了！你家门口种花了吗？': 'I love flowers the most! Have you planted any by your door?',
    '蝴蝶最喜欢有花的地方，种多一点花，蝴蝶就会飞来哦。': "Butterflies love places with flowers. Plant lots and they'll come fluttering by!",
    '卡皮老板每天都会换一批新家具，我每天都去看！': 'Kapi brings in new furniture every day. I go look every single day!',
    '早上好！早起的兔子有萝卜吃！': 'Good morning! The early bunny gets the carrot!',
    '天黑了……我有点怕黑，你陪我说会儿话吧。': "It's dark… I'm a little scared of the dark. Stay and talk with me for a bit?",
    '下雨天也有下雨天的好！听说下雨时海里会出现很稀有的大鱼！': 'Rainy days have their own charm! I heard a really rare big fish shows up in the sea when it rains!',
    '春天到啦！花都开了！': 'Spring is here! The flowers are all blooming!',
    '夏天的晚上，树上会有很厉害的甲虫哦！': 'On summer nights there are some really impressive beetles on the trees!',
    '秋天的树下会长蘑菇，你捡到过吗？': 'Mushrooms grow under the trees in fall. Have you found any?',
    '下雪啦！我们来堆雪人吧！': "It's snowing! Let's build a snowman!",
    '跟你聊天最开心了！你是我最好的朋友！': "Chatting with you is the best! You're my very best friend!",
    '我给你留了一个秘密：晚上的池塘里有超漂亮的锦鲤！': 'I saved a secret just for you: there are super pretty koi in the pond at night!',
    // 阿墨（猫，冷淡的钓鱼高手）
    '……哦，是你啊。': "…Oh. It's you.",
    '嗯？有事吗。': 'Hm? Need something?',
    '喵。……咳，我是说，你好。': 'Meow. …Ahem. I mean, hello.',
    '钓鱼这种事，急不得。浮标动一下不算，沉下去才算。': "You can't rush fishing. A twitch of the bobber doesn't count. Only when it sinks.",
    '鱼影越大，鱼越值钱。但收竿的时机也越短。': 'The bigger the shadow, the pricier the fish. And the shorter your window to reel in.',
    '我不是懒，我只是在节约体力。': "I'm not lazy. I'm conserving energy.",
    '晚上的鱼和白天的不一样。夜猫子才知道这些。': 'Night fish are different from day fish. Only us night cats know that.',
    '想赚钱？大海里的大家伙最值钱。': 'Want money? The big ones out at sea are worth the most.',
    '背包满了就去找卡皮老板卖掉，别舍不得。': "Bag full? Sell things to Kapi. Don't get attached.",
    '……这么早？我还没睡醒。': "…This early? I'm not awake yet.",
    '夜晚才是我的时间。': 'Night is my time.',
    '下雨……毛会湿。不过听说有条远古鱼只在雨天出现。': 'Rain… gets my fur wet. Though I hear an ancient fish only shows up on rainy days.',
    '春天容易犯困。': 'Spring makes me sleepy.',
    '夏天的海里有鲨鱼，看到背鳍就是了。': "There are sharks in the summer sea. If you see a fin, that's one.",
    '秋天的三文鱼会逆流而上，在河里能钓到。': 'Salmon swim upstream in fall. You can catch them in the river.',
    '冬天的鱼……也很好吃。': 'Winter fish… are tasty too.',
    '……你这人还不错。': "…You're all right.",
    '告诉你个秘密，黄金鳟只在春秋的夜晚出现在河里。别告诉别人。': "Here's a secret: golden trout only appear in the river on spring and fall nights. Keep it to yourself.",
    // 栗子（松鼠，爱吃的小农夫）
    '咔嚓咔嚓……啊！你好你好！': 'Crunch crunch… Oh! Hello, hello!',
    '你有带好吃的来吗？': 'Did you bring anything yummy?',
    '嘿！今天收成怎么样？': "Hey! How's the harvest today?",
    '用铲子在草地上翻一翻，就能种菜啦！': 'Turn over some grass with your shovel and you can grow veggies!',
    '种子在卡皮老板那儿买。记得每天浇水，长得快！': 'Buy seeds from Kapi. Water them every day and they grow faster!',
    '南瓜最值钱，但是要等好久好久……': 'Pumpkins sell for the most, but you have to wait sooo long…',
    '摇一摇果树，果子就掉下来啦。过两天又会长出来。': 'Shake a fruit tree and the fruit drops right down. It grows back in a couple of days.',
    '砍树可以得到木材，不过树要好几天才能长回来哦。': 'Chopping trees gets you wood, but they take days to grow back.',
    '石头每天能敲几下，偶尔会敲出金矿！': 'You can hit each rock a few times a day. Once in a while, out pops gold ore!',
    '早！我已经吃过三顿早饭了！': "Morning! I've already had three breakfasts!",
    '呼啊……该回窝里啦。': 'Yaaawn… time to head back to my nest.',
    '下雨不用浇水——才怪，还是要浇的！': "It's raining, so no need to water—just kidding, you still do!",
    '春天是播种的季节！': 'Spring is planting season!',
    '夏天的番茄最甜啦。': 'Summer tomatoes are the sweetest.',
    '秋天要多囤点坚果……和蘑菇！': 'Fall is for stocking up on nuts… and mushrooms!',
    '冬天也能种菜，就是有点冷。': "You can farm in winter too. It's just a bit chilly.",
    '我把最大的那颗栗子留给你！': "I'm saving my biggest chestnut just for you!",
    '悄悄告诉你，每天岛上会有几处发光的地面，用铲子挖能挖出化石！': 'Psst—every day a few spots on the island glow. Dig there with a shovel and you can find fossils!',
    // 波波（青蛙，爱发呆）
    '呱……你好呀……': 'Ribbit… hello there…',
    '今天的云，像不像一条鱼？': "Doesn't that cloud look like a fish today?",
    '啊，是你。坐下来发会儿呆吧。': "Ah, it's you. Sit down and space out for a while.",
    '我喜欢看虫子。它们都好认真地活着。': 'I like watching bugs. They all live so earnestly.',
    '树干上的虫子，要从正面慢慢靠近再挥网。': 'For bugs on tree trunks, come up slowly from the front, then swing your net.',
    '沙滩上每天都有新的贝壳被冲上来。': 'New shells wash up on the beach every day.',
    '博物馆的鹿博士什么都收，鱼啊虫啊化石啊，第一次发现的都可以捐给他。': 'Dr. Antler at the museum takes everything—fish, bugs, fossils. Anything you find for the first time, you can donate to him.',
    '萤火虫只在夏天的晚上出来，像会飞的星星。': 'Fireflies only come out on summer nights. Like flying stars.',
    '花上有时会停着瓢虫和螳螂。': 'Sometimes ladybugs and mantises rest on the flowers.',
    '早晨的露水，凉凉的，真舒服。': 'The morning dew is so cool. Feels lovely.',
    '晚上的池塘最热闹，呱呱呱。': 'The pond is liveliest at night. Ribbit, ribbit.',
    '下雨啦！呱！这是我最喜欢的天气！蜗牛也会出来散步哦。': "It's raining! Ribbit! My favorite weather! The snails come out for a stroll, too.",
    '春天，蝌蚪……啊不，我是说，万物生长。': 'Spring… tadpoles… er, I mean, everything grows.',
    '夏天虫子最多，带上网出发吧。': 'Summer has the most bugs. Grab your net and go.',
    '秋天的蟋蟀唱歌真好听。': 'The crickets sing so beautifully in fall.',
    '冬天太冷了，我只想待在泥里。': 'Winter is too cold. I just want to stay in the mud.',
    '和你一起发呆，时间过得好快。': 'Time flies when I space out with you.',
    '送你一句话：彩虹色的锹形虫，只在夏夜的树上。': 'A word for you: the rainbow stag beetle is found only on trees on summer nights.',
    // 老熊（熊，爽朗的老木匠）
    '哟，小家伙！': 'Hey there, kiddo!',
    '哈哈，来得正好！': 'Ha ha, perfect timing!',
    '今天天气不错嘛！': 'Nice weather today, eh?',
    '我年轻的时候，一个人盖了三间木屋！': 'When I was young, I built three cabins all by myself!',
    '想把房子扩建？去找卡皮老板，攒够钱就行。': 'Want a bigger house? Go see Kapi. Just save up enough coins.',
    '木材、石头、铁矿，有了这些，工作台上什么都做得出来。': 'Wood, stone, iron ore—with those you can make anything at a workbench.',
    '广场上那张工作台是大家公用的，尽管用。': 'The workbench in the plaza is for everyone. Use it all you like.',
    '我做的长椅，坐着看海最舒服。': 'The benches I make are the comfiest for watching the sea.',
    '钓鱼的诀窍？耐心，还有一点点运气，哈哈！': 'The secret to fishing? Patience, and a little bit of luck. Ha ha!',
    '早起干活，身体才好！': 'Up early and off to work—that keeps you healthy!',
    '该睡啦，明天还要早起。': 'Time for bed. Early start tomorrow.',
    '下雨天适合在家做木工。': 'A rainy day is perfect for woodworking at home.',
    '春天的木头最好砍。': 'Spring wood is the easiest to chop.',
    '夏天热得我直流汗。': "Summer's got me sweating buckets.",
    '秋天，是存粮的时候了。': 'Fall—time to stock the pantry.',
    '冬天嘛，我一般都在睡觉……开玩笑的！': 'Winter? I usually sleep right through it… just kidding!',
    '你这孩子，我是越看越喜欢！': 'The more I see of you, kid, the more I like you!',
    '我教你一招：金矿加石头，能做出一尊黄金雕像！': "Here's a trick: gold ore plus stone makes a golden statue!",
    // 小雪（企鹅，害羞）
    '啊……你、你好……': 'Oh… h-hello…',
    '是你呀……太好了。': "It's you… I'm glad.",
    '那个……今天也请多关照。': "Um… it's nice to see you again today.",
    '我、我喜欢收集贝壳……珍珠贝特别漂亮。': 'I-I like collecting shells… Pearl oysters are especially pretty.',
    '家里摆上落地灯，晚上就会暖暖的。': 'A floor lamp makes your home feel so cozy at night.',
    '墙纸和地板可以换哦，在自己家里用一下就行。': 'You can change your wallpaper and flooring, you know. Just use them inside your home.',
    '我每天都在想，房间要怎么布置才好看……': 'Every day I wonder how to make my room look nice…',
    '把家具拿在手上，对着空地按使用键就能摆出来。': 'Hold a piece of furniture, face an empty spot and press Use to set it down.',
    '不想要的家具，对着它按互动键就能收起来。': 'To put furniture away, face it and press Interact.',
    '早、早上好……': 'G-good morning…',
    '星星出来了……好漂亮。': 'The stars are out… so pretty.',
    '下雨了……我没带伞，不过企鹅不怕水。': "It's raining… I forgot my umbrella, but penguins don't mind water.",
    '春天暖暖的，有点不习惯。': "Spring is so warm… I'm not quite used to it.",
    '夏天好热……我要融化了。': "Summer is so hot… I'm going to melt.",
    '秋天的落叶，颜色真好看。': 'The fall leaves are such lovely colors.',
    '下雪了！是、是我最喜欢的季节！': "It's snowing! M-my favorite season!",
    '和你在一起，我就不那么紧张了。': "When I'm with you, I don't feel so nervous.",
    '那个……冬天的晚上，海里有会发光的灯笼鱼……': 'Um… on winter nights, there are glowing anglerfish in the sea…',

    /* ================= 成就 ================= */
    '钓鱼达人': 'Master Angler', '捕虫少年': 'Bug Catcher', '鱼类图鉴': 'Fish Catalog', '昆虫图鉴': 'Bug Catalog', '博物馆之友': 'Friend of the Museum',
    '摘果子': 'Fruit Picker', '伐木工': 'Lumberjack', '小农夫': 'Little Farmer', '园丁': 'Gardener', '考古学家': 'Archaeologist', '小商人': 'Little Merchant',
    '手工达人': 'Master Crafter', '室内设计师': 'Interior Designer', '热心肠': 'Helping Hand', '小牧场主': 'Little Rancher', '牧场守卫': 'Ranch Guardian',
    '动物之友': 'Animal Friend', '好邻居': 'Good Neighbor', '开拓者': 'Pioneer',

    /* ================= 建设项目 ================= */
    '小广场': 'Plaza',
    '把营地中间铺成石板广场，立起喷泉、长椅和四盏路灯。岛上有了中心，才会有人愿意搬来。': 'Pave the middle of camp into a stone plaza with a fountain, benches and four lamps. An island needs a heart before anyone will want to move in.',
    '营地中间铺上了石板，喷泉哗啦啦地响。现在可以规划宅地、请新居民来了！': 'The middle of camp is paved in stone and the fountain is splashing away. Now you can lay out house lots and invite new residents!',
    '我的小屋': 'My cabin',
    '把帐篷换成真正的木屋：6×5 格的房间，以后还能在杂货铺继续扩建。': 'Swap your tent for a real wooden cabin: a 6×5 room that you can expand later at the store.',
    '帐篷换成了木屋！东西都还在原来的位置。': 'Your tent is now a wooden cabin! Everything is right where you left it.',
    '卡皮杂货铺': "Kapi's Store",
    '把卡皮的小地摊盖成真正的商店：每天换一批家具，卖墙纸地板和花种，还能办房屋扩建。': "Turn Kapi's little stall into a real shop: new furniture every day, wallpaper, flooring and flower seeds, plus home expansions.",
    '卡皮把地摊搬进了新店，货架一下子摆满了。': 'Kapi moved the stall into the new store, and the shelves filled up in no time.',
    '河上的木桥': 'River bridges',
    '在西边的河上架两座木桥。河对岸是密林和小池塘，树多、石头多，鱼也不一样。': 'Build two wooden bridges over the river to the west. Across it lie thick woods and a little pond: more trees, more rocks, and different fish.',
    '两座木桥架好了，可以去河对岸了。': 'Both bridges are up. You can cross the river now.',
    '石板路和路灯': 'Stone paths & lamps',
    '把大家踩出来的小路铺成石板路，沿路点上路灯，晚上也亮堂堂的。': 'Pave the well-trodden trails with stone and line them with lamps, so the nights are nice and bright.',
    '石板路从广场铺向四面八方，路灯也亮起来了。': 'Stone paths now spread out from the plaza in every direction, and the lamps are lit.',
    '莓果岛博物馆': 'Berry Isle Museum',
    '请鹿博士来岛上开博物馆，把第一次发现的鱼、虫和化石捐进去展出，每件都有谢礼。': 'Invite Dr. Antler to open a museum on the island. Donate fish, bugs and fossils you find for the first time, and each one earns a thank-you reward.',
    '博物馆开馆了！鹿博士已经在里面等着收第一件展品。': 'The museum is open! Dr. Antler is waiting inside for the very first exhibit.',
    '东边的牧场': 'East ranch',
    '修一条往东的大路，在草原上围起栅栏、盖好畜棚。之后就能养小鸡、绵羊和奶牛——也要开始提防狐狸和狼了。': 'Build a road east, fence off the meadow and raise a barn. Then you can keep chickens, sheep and cows—and start watching out for foxes and wolves.',
    '大路通到了东边草原，牧场的栅栏和畜棚都立起来了。去告示牌买第一只小鸡吧！': 'The road now reaches the east meadow, and the ranch fences and barn are up. Go buy your first chicken at the sign!',
    '森林小路': 'Forest trail',
    '往南修一条进森林的路，沿路点灯。夜里去森林深处就不会迷路了。': "Build a lamplit trail south into the forest, so you won't get lost in the deep woods at night.",
    '通往南边森林的小路修好了。': 'The trail to the southern forest is finished.',
    '团子看见你的炊烟才划船上的岛，到现在还睡帐篷。给她盖间小屋吧！': 'Dango rowed over after she saw your campfire smoke, and she is still sleeping in a tent. Build her a cabin!',

    /* ================= 牧场数据 ================= */
    '小鸡': 'Chicken', '绵羊': 'Sheep', '奶牛': 'Cow',
    '每天下一个蛋，下在牧场的草地上。': 'Lays an egg on the ranch grass every day.',
    '喂饱两天长满一身毛，走过去就能剪。': 'Grows a full coat after two well-fed days. Walk up to shear it.',
    '每天能挤一瓶牛奶。': 'Gives a bottle of milk every day.',
    '豆豆': 'Beanie', '团团': 'Roly', '咩咩': 'Baabaa', '花花': 'Petal', '点点': 'Dottie', '毛毛': 'Fuzzy', '糖糖': 'Sugar', '米米': 'Mimi',
    '球球': 'Puffball', '朵朵': 'Bloom', '年糕': 'Mochi', '布丁': 'Pudding', '芝麻': 'Sesame', '栗子糕': 'Marron', '小满': 'Sprout', '阿福': 'Happy',

    /* ================= 新手引导 ================= */
    '走到果树前按 互动键 摇树，摘几个水果': 'Walk up to a fruit tree and press Interact to shake down some fruit',
    '拿着斧头对着树按 使用键，砍几根木材；拿铲子敲石头能得到石头': 'Hold the axe, face a tree and press Use to chop some wood; hit rocks with the shovel for stone',
    '到营地的公告板看「建设」，凑齐材料，建好第一个项目': 'Check “Build” on the camp notice board, gather the materials and finish your first project',
    '把多出来的东西卖给营地北边的卡皮': 'Sell your spare things to Kapi, just north of camp',
    '拿着钓竿，对着水里的鱼影按 使用键 抛竿，浮标下沉时再按一次': 'Hold the rod, face a fish shadow and press Use to cast; press again when the bobber sinks',
    '拿着捕虫网，靠近虫子按 使用键': 'Hold the bug net, get close to a bug and press Use',
    '用铲子翻土，种下种子，浇水，等待收获': 'Till soil with the shovel, plant seeds, water them, and wait for the harvest',
    '在工作台上做一件家具': 'Craft a piece of furniture at a workbench',
    '回到自己家，把家具摆出来': 'Go home and set out your furniture',
    '建好博物馆后，把第一次发现的鱼或虫捐进去': 'Once the museum is built, donate a fish or bug you found for the first time',

    /* ================= 地名 ================= */
    '莓果镇': 'Berry Town', '莓果小村': 'Berry Village', '开荒营地': 'Pioneer Camp',
    '人气够了！新的访客白天会坐船到码头，去看看吧。': 'The island is lively enough! A new visitor will row in to the pier by day — go and look.',
    '东边牧场草原': 'East Ranch Meadow', '东边草原': 'East Meadow', '牧场草原': 'Ranch Meadow', '南边野森林': 'South Wildwood', '野森林': 'Wildwood',
    '杂货铺': 'Store', '博物馆': 'Museum', '我家': 'My home', '我的帐篷': 'My tent', '牧场': 'Ranch', '卡皮的小摊': "Kapi's stall", '@ui_shop 卡皮的小摊': "Kapi's stall",
    '狐狸洞': 'Fox Den', '狼穴': 'Wolf Cave',

    /* ================= game.js：提示 / 飘字 / 对话 ================= */
    '附近没有空地可以放': 'No free space nearby to put that down',
    '储物柜放满了': 'Storage is full',
    '背包满了': 'Bag is full',
    '你已经在家里了': "You're already home",
    '莓币不够': 'Not enough coins',
    '种子要种在翻过的土地上（先用铲子对着草地翻土）': 'Seeds go in tilled soil (use the shovel on grass first)',
    '花要种在空的草地上': 'Flowers need an empty patch of grass',
    '椰子要种在空的沙滩上，旁边不能有别的树': 'Coconuts need empty sand with no other tree right next to them',
    '要种在空的草地上，旁边不能紧挨着别的树': 'Plant it on empty grass, not right next to another tree',
    '这里放不下': "It doesn't fit here",
    '只能在自己家里使用': 'Can only be used inside your own home',
    '菜单': 'Menu', '自己挑': 'Customize', '收起': 'Hide', '换一个': 'Shuffle', '走到哪，按一下行动键，面前是什么就做什么。': 'Walk up to anything and press the action button — it does whatever fits.', '收编外星小怪，一起把荒岛变成家': 'Tame little aliens and turn a wild island into home', '打残的外星虫、草地上的小毛球……都能变成帮你干活的伙伴。': 'Beaten-up alien bugs, fluffballs on the grass... all of them can become buddies who work for you.',
    '这块地留给以后的村子，往旁边挪一挪吧': 'This patch is set aside for the future village — try a little to the side',
    '这里是规划好的建设用地，先留着吧（公告板上能看到要建什么）': 'This lot is reserved for building, so leave it clear (the notice board shows what goes here)',
    '这块石头今天已经敲不出东西了，明天再来': 'This rock is tapped out for today. Come back tomorrow',
    '还是小芽呢，用铲子可以移走': "It's still a sprout. You can move it with the shovel",
    '树桩过几天会重新长成大树': 'The stump will grow back into a tree in a few days',
    '树已经长大了，要用斧头砍': "This tree is grown. You'll need the axe",
    '把作物铲掉了': 'Dug up the crop',
    '要面对水面才能钓鱼': 'Face the water to fish',
    '今天已经浇过水了': 'Already watered today',
    '已经成熟了，快收获吧': "It's ripe. Harvest it!",
    '长得更快了！': 'Growing faster!',
    '空地 —— 以后会有新邻居搬来': 'Empty lot — a new neighbor will move in someday',
    '篝火噼啪作响，暖洋洋的。': 'The campfire crackles. So toasty.',
    '在木桩上坐了一会儿。': 'You sat on the log for a while.',
    '喷泉哗啦啦地响，凉凉的。': 'The fountain splashes away. Nice and cool.',
    '坐下歇了一会儿，看了看天。': 'You sat down for a rest and gazed at the sky.',
    '小芽正在努力长大': 'The little sprout is doing its best to grow',
    '树桩。过几天会重新长成大树': 'A stump. It will grow back into a tree in a few days',
    '好硬的石头。用斧头或铲子敲敲看？': 'A solid rock. Try hitting it with the axe or shovel?',
    '地面在发光……用铲子挖挖看！': 'The ground is glowing… dig it up with the shovel!',
    '使用工作台': 'Use workbench', '睡到明天早上': 'Sleep until morning', '收起来': 'Put away', '算了': 'Never mind', '要做什么？': 'What would you like to do?',
    '门上挂着牌子：「出门散步啦！」': 'A sign hangs on the door: “Out for a walk!”',
    '早上好！新的一天开始了': 'Good morning! A new day begins',
    '收竿太早，鱼被吓跑了……': 'Reeled in too early. The fish got spooked…',
    '附近好像没有鱼影……换个有鱼影的地方试试': 'No fish shadows nearby… try a spot where you can see one',
    '慢了一步，鱼跑掉了……': 'Too slow. The fish got away…',
    '聊聊天': 'Chat', '有什么要帮忙的吗？': 'Need a hand with anything?', '送礼物': 'Give a gift', '再见': 'Bye',
    '再聊聊': 'Keep chatting', '回头见': 'See you',
    '今天已经麻烦过你啦，明天再说吧！': "You've already helped me today. Let's talk tomorrow!",
    '好的': 'OK', '不客气': "You're welcome", '我再留着用用': "I'll hang on to it", '好吧': 'All right',
    '今天已经收过你的礼物啦，心意我领了！': "You already gave me a gift today. It's the thought that counts!",
    '嗯？改变主意了吗？': 'Hm? Changed your mind?',
    '这个你自己留着用吧！': 'You should keep that for yourself!',
    '点一个物品送出去。': 'Tap an item to give it.',
    '哇——！是给我的房子吗？！有屋顶、有窗户，还有烟囱！\n谢谢你！我再也不用怕下雨了！': "Wow—! A house, for me?! It has a roof, and windows, and even a chimney!\nThank you! No more worrying about the rain!",
    // 屏幕下方的操作提示（手机按钮上最多显示 14 个字符）
    '快收竿！': 'Reel in!', '等待鱼上钩…（使用键收竿）': 'Waiting for a bite… (Use to reel in)',
    '钻进帐篷': 'Enter tent', '出门（向下走）': 'Exit (walk down)',
    '摇树摘果子': 'Shake for fruit', '摇一摇': 'Shake tree',
    '看公告板': 'Read board', '逛逛卡皮的小摊': 'Browse stall', '看看告示牌': 'Read sign', '烤烤火': 'Warm up', '坐一会儿': 'Sit a while',
    '拔草': 'Pull weeds', '采蘑菇': 'Pick mushroom', '用铲子挖！': 'Dig with shovel!',

    /* ================= mobs.js：牧场 / 狐狸 / 狼 ================= */
    '牧场的动物们吃饱了，去看看有没有蛋、奶和羊毛吧': 'The ranch animals are well fed. Go check for eggs, milk and wool',
    '森林那边传来狼嚎——今晚狼群可能会下山。天黑前记得关好牧场的门！': 'Howls echo from the forest—the wolves may come down tonight. Shut the ranch gate before dark!',
    '牧羊犬「阿旺」住进了狗屋。它会帮你赶狐狸、咬狼。': "Lucky the sheepdog has moved into the kennel. He'll chase off foxes and bite wolves for you.",
    '门开了': 'Gate opened', '门关好了': 'Gate closed',
    '狐狸从洞里探出头，冲你摇了摇尾巴。': 'The fox pokes its head out of the den and wags its tail at you.',
    '树根底下有个洞，洞口散落着几根橘色的毛。': "There's a hole under the tree roots, with a few orange hairs scattered around the entrance.",
    '全部拿回来': 'Take everything back', '离开': 'Leave',
    '狐狸叼走了水果，蹭了蹭你的手——它把你当朋友了！以后不会再来偷东西，偶尔还会带礼物来看你': "The fox took the fruit and nuzzled your hand—you're friends now! No more stealing, and it may even visit with gifts",
    '狐狸开心地叼走了水果': 'The fox happily trots off with the fruit',
    '黑漆漆的洞里有几双绿莹莹的眼睛在盯着你……还是白天再来吧。': 'Several pairs of glowing green eyes stare at you from the pitch-dark cave… Better come back in daylight.',
    '赶紧走': 'Hurry away',
    '一个很深的山洞，里面传来低低的呼噜声。狼白天都在睡觉。': 'A deep cave. Low snoring drifts out from inside. Wolves sleep all day.',
    '悄悄离开': 'Sneak away', '悄悄带它们回家': 'Quietly take them home', '再等等': 'Not yet',
    '狗屋：阿旺的窝。有它在，狐狸不敢靠近牧场，狼来了它也会上去咬': "Kennel: Lucky's place. With him around, foxes steer clear of the ranch, and he'll bite any wolf that shows up",
    '空狗屋': 'Empty kennel', '领养': 'Adopt', '以后再说': 'Maybe later',
    '关上牧场的门': 'Close gate', '打开牧场的门': 'Open gate', '查看牧场': 'View ranch', '阿旺的狗屋': "Lucky's kennel", '看看狐狸洞': 'Check fox den', '看看狼穴': 'Check wolf cave',
    '抓住狐狸！': 'Grab the fox!', '摸摸阿旺': 'Pet Lucky',
    '你一把抓住了狐狸的尾巴！': 'You grabbed the fox by the tail!',
    '啪！狐狸挨了一下，': 'Whack! That got the fox.',
    '哐——狐狸吓得松了口，': 'CLANG! The startled fox let go.',
    '狐狸吓了一大跳，夹着尾巴跑了': 'The startled fox ran off with its tail between its legs',
    '哐——！': 'CLANG!',
    '菜地': 'the crops',
    '有只狐狸鬼鬼祟祟地溜向菜地……（走近它，或者挥工具吓跑它）': 'A fox is sneaking toward the crops… (walk up to it or swing a tool to scare it off)',
    '有只狐狸鬼鬼祟祟地溜向牧场……（走近它，或者挥工具吓跑它）': 'A fox is sneaking toward the ranch… (walk up to it or swing a tool to scare it off)',
    '狐狸发现了你，一溜烟跑了': 'The fox spotted you and bolted',
    '阿旺把狐狸吼跑了': 'Lucky barked the fox away',
    '狐狸正要下嘴，被你吓跑了': 'You scared the fox off just before it could bite',
    '嗷呜——狼群下山了，正往牧场来！（挥动手里的工具能赶跑它们，地图上能看到它们的位置）': 'Awoooo—the wolves are coming down, heading for the ranch! (Swing your tool to drive them off; the map shows where they are)',
    '昨晚狼群来过。牧场的门关得好好的，它们绕了几圈就走了': 'The wolves came last night. The gate was shut tight, so they circled a few times and left',
    '昨晚狼群来过，被阿旺赶跑了。不过牧场的门没关，有点悬——睡前记得关门': 'The wolves came last night and Lucky chased them off. But the gate was open—close call! Remember to shut it before bed',
    '牧场的门被狼撞开了！': 'The wolves smashed the ranch gate open!',

    /* ================= ui.js：窗口 ================= */
    // 捕获
    '新发现': 'New!', '可以捐给博物馆': 'Can be donated to the museum',
    // 背包
    '可以卖掉，或者捐给博物馆。': 'Sell it, or donate it to the museum.',
    '售价': 'Sells for',
    '树桩': 'Stump', '放到快捷栏': 'To hotbar', '拿在手上': 'Hold', '放在地上': 'Drop', '全部放下': 'Drop all', '拿着走': 'Done', '换位置': 'Move', '取消换位': 'Cancel move', '再点一个格子，和它换位置。': 'Tap another slot to swap with it.', '点一下物品就拿在手上，再点一下收起背包。': 'Tap an item to hold it. Tap it again to close the bag.',
    '点一个物品查看；再点另一个格子可以交换位置。带数字的 8 格是快捷栏。': 'Tap an item to inspect it; tap another slot to swap places. The 8 numbered slots are your hotbar.',
    '存在储物柜里。': 'Kept in storage.',
    '取出': 'Take out', '全部取出': 'Take all', '存进储物柜': 'Store',
    '储物柜': 'Storage',
    '回到自己家里，就可以把东西存进储物柜，背包满了也不怕。': 'Back at your own home you can put things in storage, so a full bag is nothing to worry about.',
    '柜子是空的。选中背包里的东西，再点「存进储物柜」。': 'Storage is empty. Select something in your bag, then tap “Store”.',
    // 商店
    '买': 'Buy', '种子与树苗': 'Seeds & saplings', '工具': 'Tools',
    '地摊上只摆得下这些。在公告板的「建设」里把杂货铺盖起来，就有家具、墙纸和花种了。': "That's all the stall can hold. Build the store from “Build” on the notice board to get furniture, wallpaper and flower seeds.",
    '今日家具（每天更换）': "Today's furniture (changes daily)", '工具与牧场用品': 'Tools & ranch supplies',
    '高价': 'Hot', '卖 1': 'Sell 1', '全卖': 'Sell all',
    '背包里没有可以卖的东西。': 'Nothing in your bag to sell.',
    '我的家': 'My home',
    '你现在还住帐篷。先在公告板的「建设」里盖好「我的小屋」，才能继续扩建。': "You're still living in a tent. Build “My cabin” from “Build” on the notice board first, then you can expand.",
    '扩建': 'Expand', '已经是最大的房子啦！': 'Your home is already as big as it gets!',
    '屋顶颜色（免费）': 'Roof color (free)',
    '购买': 'Buy', '出售': 'Sell', '房屋': 'Home',
    // 手工
    '用收集到的材料制作家具和工具。': 'Craft furniture and tools from the materials you gather.',
    '制作': 'Craft',
    // 博物馆
    '鱼类': 'Fish', '昆虫': 'Bugs', '化石': 'Fossils', '贝壳': 'Shells', '化石与贝壳': 'Finds',
    '第一次发现的鱼、虫、化石和贝壳，都可以捐给博物馆哦。': 'Any fish, bug, fossil or shell you find for the first time can be donated to the museum.',
    // 公告板
    '写点什么贴上去…': 'Write a note to pin up…',
    '天气预报': 'Forecast', '凌晨': 'Night', '上午': 'AM', '下午': 'PM', '夜晚': 'Eve',
    '撕掉': 'Remove', '贴上去': 'Post', '公告板': 'Notice board',
    '已建成': 'Built', '建造': 'Build', '全部建成！': 'All built!',
    '砍树得木材，铲子敲石头得石头和铁矿': 'Chop trees for wood; hit rocks with the shovel for stone and iron ore',
    '建设': 'Build', '公告': 'Notices',
    // 手册
    '点一个已发现的条目查看它出现的地点、季节和时间。': 'Tap a discovered entry to see where, in which season and at what time it appears.',
    '全部达成！': 'All earned!',
    '还没打过招呼': 'Not met yet',
    '好感': 'Friendship',
    '今日委托：': "Today's request:", '今天的委托已完成': "Today's request is done",
    '完成！': 'Done!', '今天的清单全部完成了！': "Today's list is all done!", '三件全部完成的额外奖励': 'Bonus for finishing all three',
    '连续天数越多奖励越高，还会送一件家具或墙纸地板。': 'The longer your streak, the bigger the bonus—plus a piece of furniture, wallpaper or flooring.',
    '图鉴': 'Catalog', '成就': 'Awards', '居民': 'Friends', '今日清单': 'To-do',
    '岛民手册': "Islander's Journal",
    // 地图
    '岛屿地图': 'Island map',
    '红点是你，头像是正在外面活动的居民。狼群下山或狐狸出没时，地图上会出现闪动的圆点。': 'The red dot is you; the portraits are residents who are out and about. Blinking dots appear when wolves come down or a fox is on the prowl.',
    // 牧场
    '食槽': 'Trough', '门开着': 'Gate open', '门关着': 'Gate closed', '阿旺在岗': 'Lucky on duty', '还没有狗': 'No dog yet',
    '狼群正在袭击牧场！挥动工具打它们，铜锣能一次吓退一圈。': 'Wolves are raiding the ranch! Swing a tool to hit them; the gong scares off everything around you at once.',
    '今晚狼群会下山（晚上 9 点以后）。人在场就拿工具打跑它们；不在场的话，睡前把门关上它们就进不来。': "The wolves will come down tonight (after 9 PM). If you're here, drive them off with a tool; if not, shut the gate before bed and they can't get in.",
    '被狼叼走了，在狼穴': 'Taken by wolves—in the wolf cave', '被狐狸叼走了，在狐狸洞': 'Taken by the fox—in the fox den',
    '毛长好了，可以剪': 'Wool is ready to shear', '可以挤奶了': 'Ready to milk', '今天摸过了': 'Petted today', '想被摸摸': 'Wants a pat',
    '改名': 'Rename', '好': 'OK',
    '我的动物': 'My animals',
    '牧场还空着。先买一只小鸡试试吧——记得往食槽里放饲料，每天摸一摸它。': 'The ranch is empty. Try starting with a chicken—remember to put feed in the trough and give it a pat every day.',
    '买动物': 'Buy animals',
    '牧羊犬': 'Sheepdog', '赶狐狸、咬狼。你不在的晚上也多一层保险。': "Chases foxes, bites wolves. Extra protection on nights when you're away.",
    '牧场须知': 'Ranch notes',
    '· 每天零点动物各吃一份饲料，吃饱了才出产品：鸡蛋下在草地上，羊毛和牛奶走过去收。': '· At midnight each animal eats one portion of feed. Only fed animals produce: eggs are laid on the grass; walk up to an animal to collect wool or milk.',
    '· 每天摸一摸涨好感，': '· Pet them every day to raise affection. At 3 ',
    '满 3 颗以后有机会一次收两份。': 'or more, you may collect double.',
    '· 白天偶尔有狐狸来偷蛋、偷鸡、偷成熟的菜：走近它或挥工具就能吓跑，叼着东西的可以追上去抢回来。': "· Foxes sometimes come by day to steal eggs, chickens and ripe crops: walk up or swing a tool to scare them off, and chase one down to take back what it's carrying.",
    '· 被叼走的动物不会有事，都在森林里的狼穴或狐狸洞，去了就能带回来。': "· Stolen animals are never harmed. They're in the wolf cave or the fox den in the forest; just go and bring them home.",
    '我的牧场': 'My ranch',
    // 帮助
    '欢迎来到莓果岛': 'Welcome to Berry Isle',
    '这是一座可以慢慢生活的小岛：钓鱼、捉虫、种田、砍树、做家具、布置自己的家，和岛上的居民做朋友。没有任务期限，想做什么都可以。': 'This is a little island for taking life slow: fish, catch bugs, farm, chop trees, craft furniture, decorate your home and make friends with the residents. No deadlines—do whatever you like.',
    '这是一座还没有人住过的荒岛。你和向导团子带着两顶帐篷、几件工具上了岸，卡皮在旁边支了个小地摊——除此之外，什么都还没有。': 'This is a wild island where no one has ever lived. You and your guide Dango came ashore with two tents and a few tools, and Kapi has set up a little stall nearby. Other than that, there is nothing here yet.',
    '砍树、敲石头、钓鱼、捉虫，把材料和莓币攒起来，到营地的': 'Chop trees, break rocks, fish and catch bugs to save up materials and coins, then head to the ',
    '上一样一样地建：广场、小屋、杂货铺、桥、博物馆、牧场……每建好一处，岛就热闹一点，新邻居也会搬来。没有期限，慢慢来。': ' at camp and build things one by one: a plaza, cabins, a store, bridges, a museum, a ranch… Each one makes the island a little livelier, and new neighbors will move in. No deadlines—take your time.',
    '操作': 'Controls',
    '/ 方向键：走路（触屏用左下角摇杆）': '/ arrow keys: walk (on touch screens, use the stick at bottom left)',
    '：使用手上的东西（挥斧、抛竿、挥网、播种、摆家具…）': ': use the held item (swing the axe, cast, swing the net, sow seeds, place furniture…)',
    '：互动（摇树、捡东西、说话、进门、收起家具…）': ': interact (shake trees, pick things up, talk, enter doors, put furniture away…)',
    '或滚轮：切换快捷栏': 'or mouse wheel: switch hotbar slot',
    '手机或鼠标：点一下地面就会走过去；点树、东西、居民或房门，会自己走到旁边并互动。': 'Touch or mouse: tap the ground to walk there; tap a tree, item, resident or door to walk over and interact.',
    '小贴士': 'Tips',
    '水里的黑影就是鱼。抛竿到它附近，浮标晃动别急，「': 'Dark shadows in the water are fish. Cast near one and stay calm while the bobber wobbles; reel in the moment “',
    '」沉下去的瞬间再收竿。': '” appears and the bobber sinks.',
    '虫子有的白天出来，有的晚上出来；花上、树上、沙滩上各有不同。': 'Some bugs come out by day, others at night; flowers, trees and the beach each have their own.',
    '铲子对着草地翻土 → 播种 → 每天浇水 → 收获。水果和树苗可以直接种在草地上。': 'Till grass with the shovel → sow seeds → water daily → harvest. Fruit and saplings can be planted straight on grass.',
    '公告板的「建设」里列着所有能建的东西和要用的材料。斧头砍树出木材；铲子敲石头出石头、黏土和铁矿（每块石头每天能敲 6 下）。': '“Build” on the notice board lists everything you can build and what it costs. Chop trees with the axe for wood; hit rocks with the shovel for stone, clay and iron ore (6 hits per rock per day).',
    '营地北边是卡皮的小摊，什么都收。盖成杂货铺以后货更全；博物馆建好后，新发现的东西先捐一份吧！': "Kapi's stall, north of camp, buys anything. Once it becomes a store it stocks much more. After the museum is built, donate one of each new find first!",
    '左上角的「清单」每天有 3 件小事，做完有奖励；连续几天都做完，奖励更多。': 'The “To-do” pill at top left has 3 little tasks a day, each with a reward. Finish them all several days in a row for bigger bonuses.',
    '背包满了？回到自己家，打开背包就能把东西存进储物柜。': 'Bag full? Go home and open your bag to put things in storage.',
    '在自己家摆一张床，就能一觉睡到第二天早上。': 'Place a bed in your home and you can sleep straight through to the next morning.',
    '牧场要先在公告板上建。建好后沿着大路一直往东：在告示牌买小鸡、绵羊、奶牛，往食槽放饲料（杂草也行），每天摸一摸，就有蛋、羊毛和牛奶。': 'The ranch must be built from the notice board first. Then follow the road east: buy chickens, sheep and cows at the sign, put feed in the trough (weeds work too), pet them daily, and you get eggs, wool and milk.',
    '白天偶尔有狐狸来偷蛋偷菜：走近或挥工具就能吓跑；它叼着东西跑的时候追上去按互动，能抢回来。': 'Foxes sometimes come by day to steal eggs and crops: walk up or swing a tool to scare them off. If one runs away with something, chase it and press Interact to take it back.',
    '有些晚上狼群会下山（左上角会提前提醒）。挥工具能打跑它们，铜锣能吓退一圈；睡前关好牧场的门，它们就进不来。被叼走的动物都在南边森林的狼穴里，白天去接就行。': "Some nights the wolves come down (you'll get a warning at top left). Swing a tool to drive them off, or bang the gong to scare all those nearby; shut the ranch gate before bed and they can't get in. Stolen animals wait in the wolf cave in the southern forest—just fetch them by day.",
    '岛上的一天是现实的 24 分钟，一个季节 7 天。不同季节、时间、天气会出现不同的鱼和虫。': 'A day on the island lasts 24 real minutes, and a season lasts 7 days. Different fish and bugs appear by season, time and weather.',
    '开始生活！': "Let's go!",
    // 设置
    '音乐': 'Music', '音效': 'Sound',
    '光影特效': 'Lighting effects', '卡顿的话可以切到「简洁」': 'Switch to “Simple” if the game stutters',
    '华丽': 'Fancy', '简洁': 'Simple',
    '语言 / Language': 'Language',
    '换造型': 'Change look', '玩法说明': 'How to play',
    '存档': 'Save data',
    '把存档码粘贴到这里，再点「读取存档码」': 'Paste a save code here, then tap “Import code”',
    '游戏会自动保存在这台设备的浏览器里。换设备或清理浏览器前，记得导出存档码。': "The game saves automatically in this device's browser. Export a save code before switching devices or clearing browser data.",
    '这个浏览器不允许保存数据：关掉页面进度就会丢失，请用存档码手动备份。': "This browser won't allow saving: your progress is lost when you close the page, so back up manually with a save code.",
    '生成存档码': 'Export code', '读取存档码': 'Import code', '删除存档重新开始': 'Delete save & restart', '再点一次确认删除': 'Tap again to confirm',
    '存档码已复制': 'Save code copied', '存档码不正确': 'Invalid save code',
    '智能工具': 'Smart tools', '面对树、石头、水面、作物时自动换成合适的工具': 'Auto-switch to the right tool when facing trees, rocks, water or crops',
    '开': 'On', '关': 'Off',
    // 标题 / 捏人
    '从一顶帐篷开始的小岛生活': 'Island life from a single tent',
    '给自己起个名字': 'Enter your name', '点一下转身': 'Tap to turn',
    '名字': 'Name', '芽芽': 'Sprig', '嘀嘀': 'Beep', '狐灵': 'Ember', '种田快 · 藤鞭': 'Fast farmer · vine whip', '建造快 · 远攻': 'Fast builder · ranged', '单挑强 · 闪避': 'Duelist · dodge', '毛色': 'Color', '衣服': 'Outfit', '换个颜色': 'New colors', '种田快': 'Fast farmer', '藤鞭': 'Vine whip', '建造快': 'Fast builder', '远攻': 'Ranged', '单挑强': 'Duelist', '闪避': 'Dodge', '肤色': 'Skin', '发型': 'Hair', '发色': 'Color', '上衣': 'Top', '裤子': 'Pants',
    '短发': 'Short', '长发': 'Long', '刺猬头': 'Spiky', '丸子头': 'Bun', '双马尾': 'Pigtails',
    '换个造型': 'Change your look', '就这样': 'Done',
    '重新开始': 'Start over', '确定删除旧存档？再点一次': 'Delete old save? Tap again',
    '继续游戏': 'Continue', '上岛！': 'Set off!',
    /* ================= 防御设施 / 乌鸦 / 野猪 ================= */
    '立在菜地边：乌鸦和狐狸不敢碰它周围 4 格内的作物。': "Stand it by your field: crows and foxes won't touch crops within 4 tiles of it.",
    '火把': 'Torch', '夜里照亮一小片地方。狼和野猪怕火，靠近它时会放慢脚步。': 'Lights up a small area at night. Wolves and boars fear fire and slow down near it.',
    '弹弓塔': 'Slingshot tower', '自动用小石子打跑 5 格内的狼、野猪、狐狸和乌鸦。': 'Automatically pelts wolves, boars, foxes and crows within 5 tiles with pebbles.',
    '荆棘陷阱': 'Bramble trap', '踩上去的狼和野猪会被扎一下、愣住一会儿。能用 3 次。': 'Wolves and boars that step on it get pricked and stunned for a moment. Works 3 times.',
    '家具': 'Furniture', '防御': 'Defense',
    '把防御设施摆在菜地和牧场边上：拿在手里能看到作用范围，对着它按互动键可以收起来。': 'Place defenses beside your field and ranch: hold one to see its range; face it and press Interact to put it away.',
    '种了菜就会招来偷吃的：白天是乌鸦，傍晚和夜里是野猪。挥工具能赶走它们；在工作台的「防御」里做稻草人、火把、荆棘陷阱和弹弓塔，摆在菜地边帮你守着。': 'Crops attract thieves: crows by day, boars in the evening and at night. Swing a tool to drive them off, or craft scarecrows, torches, bramble traps and slingshot towers under “Defense” at the workbench and set them by your field to stand guard.',
    '拿着工具时会自动换成合适的那一把（面对树用斧头、石头用铲子、水面用钓竿）。按住使用键可以连续砍树。Q / R 切换快捷栏，T 只在工具间轮换。': 'While you hold a tool, it switches to the right one automatically (axe for trees, shovel for rocks, rod for water). Hold Use to keep chopping. Q / R cycle the hotbar; T cycles through tools only.',
    '昨晚狼群来过，被牧场边的弹弓塔打跑了。不过门没关，有点悬——睡前记得关门': 'The wolves came last night and the slingshot tower by the ranch drove them off. But the gate was open—close call! Remember to shut it before bed',
    '弹弓塔打中了狐狸，': 'The slingshot tower hit the fox.',
    '荆棘陷阱用坏了，再做一个吧': 'The bramble trap wore out. Time to craft another',
    '一群乌鸦在菜地上空转了几圈，被稻草人吓得不敢落下来': 'A flock of crows circled over the field, but the scarecrow scared them out of landing',
    '乌鸦来啄菜苗了！走过去或者挥工具把它们赶走（稻草人能让它们不敢落地）': 'Crows are pecking at your seedlings! Walk up or swing a tool to shoo them away (a scarecrow keeps them from landing)',
    '野猪来拱菜地了！挥工具赶走它们（火把让它们慢下来，弹弓塔和荆棘陷阱会帮你打）': 'Boars are rooting up your field! Swing a tool to drive them off (torches slow them down; slingshot towers and bramble traps fight for you)',
    '野猪拱掉了一棵菜！': 'A boar rooted up one of your crops!',
    '乌鸦啄掉了一棵菜苗！': 'A crow pecked up one of your seedlings!',
    // 造型
    '波波头': 'Bob', '马尾': 'Ponytail', '卷卷头': 'Curly',
    '帽饰': 'Hat', '不戴': 'None', '草帽': 'Straw hat', '鸭舌帽': 'Cap', '蝴蝶结': 'Bow', '花环': 'Flower crown', '眼镜': 'Glasses', '头巾': 'Bandana',
    '服装': 'Outfit', 'T 恤': 'T-shirt', '背带裤': 'Overalls', '条纹衫': 'Stripes', '连衣裙': 'Dress', '围巾': 'Scarf',
  };

  /* ---------- 由数据表拼出来的句子（需要冠词 / 小写的地方直接生成整句） ---------- */
  const lc = (s) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
  const an = (s) => (/^[aeiou]/i.test(s) ? 'an ' : 'a ') + lc(s);
  const D = BI.D || {};
  for (const sp of (D.FISH || []).concat(D.BUGS || [])) {
    const en = exact[sp.n]; if (!en) continue;
    exact['钓到了' + sp.n + '！'] = 'You caught ' + an(en) + '!';
    exact['抓到了' + sp.n + '！'] = 'You caught ' + an(en) + '!';
  }
  // 今天高价收购的种类（句子里用小写复数）
  const HOT = { '鱼': 'fish', '虫': 'bugs', '水果': 'fruit', '贝壳': 'shells', '农作物': 'crops', '化石': 'fossils' };
  for (const k in HOT) {
    exact['欢迎光临～今天高价收购「' + k + '」，多给五成！'] = "Welcome~ Today I'm paying 50% extra for " + HOT[k] + '!';
    exact['小本生意，什么都收～今天高价收购「' + k + '」，多给五成！'] = "Just a little stall, but I'll buy anything~ Today I'm paying 50% extra for " + HOT[k] + '!';
    exact['跑船的小买卖，什么都收～今天高价收购「' + k + '」，多给五成！'] = "Just a little trading boat, but I'll buy anything~ Today I'm paying 50% extra for " + HOT[k] + '!';
    exact['今日高价收购：' + k + '（售价 ×1.5）'] = "Today's hot item: " + HOT[k] + ' (sells for ×1.5)';
  }
  exact['鱼'] = 'Fish'; exact['虫'] = 'Bugs'; exact['水果'] = 'Fruit'; exact['农作物'] = 'Crops';


  /* ================= 从零开荒 / 访客 ================= */
  Object.assign(exact, {
    '石斧': 'Stone axe', '绑在树枝上的一块尖石头。能砍树，就是要多砍几下。': 'A sharp stone lashed to a stick. It can fell trees—it just takes a few more swings.',
    '帐篷包': 'Tent kit', '卷起来的帐篷。带到营地的空地（插着四根木桩）上搭起来。': 'A rolled-up tent. Take it to the camp clearing (the one with four stakes) and pitch it there.',
    '营火': 'Campfire kit', '一捆树枝加一圈石头。带到营地中间的石圈里生起来。': 'A bundle of branches and a ring of stones. Light it in the stone ring in the middle of camp.',
    '简易工作台': 'Simple workbench', '木头钉成的工作台。摆到营地里插着红布条的木桩那儿。': 'A workbench nailed together from wood. Set it up by the stake with the red ribbon at camp.',
    '一块木牌子。立到营地里插着红布条的木桩那儿。': 'A wooden board. Put it up by the stake with the red ribbon at camp.',
    '树枝': 'Branch', '地上捡的、树上摇下来的枯树枝。': 'Dry branches picked up off the ground or shaken out of trees.',
    '睡袋': 'Bedroll', '铺在帐篷里的睡袋。对着它按互动键，就能一觉睡到天亮。': 'A bedroll laid out in your tent. Interact with it to sleep until morning.',
    '小码头': 'Little pier', '在北边上岸的沙滩上，往海里搭一道木栈桥。有了码头，跑船的商人才能靠岸。': 'Build a wooden jetty out into the sea from the north beach where you landed. With a pier, a trading boat can dock.',
    '小码头搭好了！团子说，明天就给卡皮捎信——他的货船隔一天来一趟。': "The pier is done! Dango says she'll send word to Kapi tomorrow—his boat comes every other day.",
    '蔬菜': 'Vegetable', '虫子': 'Bug', '材料': 'Material', '花': 'Flower',
    '岛上还没有莓币呢：清单的奖励先记在公告板上，等有了买卖再兑现。': "There are no coins on the island yet: list rewards are written down on the notice board and paid out once trade begins.",
    '还没有家呢——先去营地空地把帐篷搭起来吧': 'No home yet—pitch your tent at the camp clearing first',
    '划着它漂到了这座岛。船底有点漏水，暂时别想出海了。': "You drifted to this island in it. The hull leaks a little—no going back to sea for now.",
    '现在还没什么要麻烦你的！等岛上热闹起来再说吧。': "Nothing to ask of you yet! Let's wait until the island gets livelier.",
    '看看小船': 'Look at the boat', '捡起树枝': 'Pick up branch', '捡起小石子': 'Pick up pebble',
    '小屋盖好啦！有屋顶、有窗户……谢谢你！\n今晚我再在帐篷里睡最后一晚，明天一早就搬进去！': "My cabin is done! A roof, windows… thank you!\nI'll sleep in my tent one last night and move in first thing tomorrow!",
    '帐篷要搭在营地的空地上——岛中间偏南、插着四根木桩的那块地。': 'The tent goes on the camp clearing—the spot with four stakes, a little south of the middle of the island.',
    '营火要生在营地中间的石圈里。': 'The campfire goes in the stone ring in the middle of camp.',
    '工作台要摆在营地里插着红布条的木桩那儿。': 'The workbench goes by the stake with the red ribbon at camp.',
    '公告板要立在营地里插着红布条的木桩那儿。': 'The notice board goes by the stake with the red ribbon at camp.',
    '营地的空地，插着四根木桩。带着帐篷包来，就能在这里搭帐篷。': 'The camp clearing, marked with four stakes. Bring your tent kit and you can pitch it here.',
    '一圈石头围起来的火塘。在背包的「随手做」里做一堆营火，就能在这里生火。': 'A fire pit ringed with stones. Make a campfire kit under “Handmade” in your bag and you can light it here.',
    '插着红布条的木桩：这里留给工作台。': 'A stake with a red ribbon: this spot is for the workbench.',
    '插着红布条的木桩：这里留给公告板。': 'A stake with a red ribbon: this spot is for the notice board.',
    '搭起帐篷': 'Pitch tent', '生起营火': 'Light campfire', '摆上工作台': 'Set up workbench', '立起公告板': 'Put up notice board',
    '营地空地': 'Camp clearing', '火塘': 'Fire pit', '工作台的位置': 'Workbench spot', '公告板的位置': 'Notice board spot',
    '营地里已经有了': 'Camp already has one', '先把帐篷搭起来吧。': 'Pitch the tent first.', '先把工作台摆好吧。': 'Set up the workbench first.',
    '帐篷搭好了！钻进去，在睡袋上就能一觉睡到天亮。': 'Tent pitched! Crawl inside and sleep on the bedroll until morning.',
    '营火噼啪作响，一缕炊烟慢慢飘上了天空……': 'The campfire crackles, and a thin column of smoke drifts up into the sky…',
    '工作台立起来啦！在上面就能做铲子、钓竿、捕虫网和浇水壶了。': 'The workbench is up! You can make a shovel, fishing rod, bug net and watering can on it.',
    '还有还有——我们再立一块公告板吧！以后要建什么、每天做什么，都写在上面。木材 5 根、树枝 2 根，在「随手做」里就能做！': "And and—let's put up a notice board too! We'll write down what to build and what to do each day. 5 wood and 2 branches, under “Handmade”!",
    '工作台摆好了！在上面可以做各种工具。': 'Workbench set up! You can make all kinds of tools on it.',
    '公告板立好啦！要建的东西，我都写在「建设」那一页了。': "The notice board is up! I've written everything we can build on the “Build” page.",
    '对了，我有个跑船做买卖的朋友叫卡皮。要是岛上有个码头，他的货船就能靠岸——到时候就能拿东西换莓币了！': "Oh, I have a friend called Kapi who trades by boat. If the island had a pier, his boat could dock—then we could trade things for Berry Coins!",
    '码头就修在你上岸的北边沙滩吧！': "Let's build the pier on the north beach where you landed!",
    '远处的海面上，一条粉色的小船靠了岸……有人朝这边跑过来了！': 'Out on the water, a little pink boat has landed… someone is running this way!',
    '呼——呼——！果然有人！我在海上漂了好几天，昨天晚上忽然看见这边升起了一缕炊烟！': "Huff—huff—! Someone IS here! I'd been drifting at sea for days, and last night I suddenly saw smoke rising from this island!",
    '我叫团子！你是一个人上岛的吗？好厉害……这座岛好漂亮，我也想住下来！': "I'm Dango! Did you come here all by yourself? Amazing… This island is so pretty, I want to live here too!",
    '我的帐篷就搭在你的旁边吧。这个送你——芜菁种子！等有了铲子，就能翻土种菜啦。': "I'll pitch my tent next to yours. And this is for you—turnip seeds! Once you have a shovel, you can till the soil and grow them.",
    '咦，你连工作台都摆好啦！那我们再立一块公告板吧——木材 5 根、树枝 2 根，在「随手做」里就能做。': "Oh, you've already set up a workbench! Then let's put up a notice board—5 wood and 2 branches, under “Handmade”.",
    '不过光有营火可不够。我们做一张工作台吧！有了它，就能做铲子、钓竿这些工具了。': "But a campfire alone won't do. Let's make a workbench! With it we can make tools like a shovel and a fishing rod.",
    '团子在你的帐篷旁边搭起了她的帐篷。': 'Dango pitched her tent next to yours.',
    '哟——！你就是团子说的那位岛主吧？我是卡皮，跑船做点小买卖。': "Ahoy—! You must be the islander Dango told me about. I'm Kapi—I trade a little by boat.",
    '码头修得真结实！以后我隔一天来一趟，岛上捡到、钓到、种出来的东西，我都收。': "That's a sturdy pier! I'll come by every other day, and I'll buy whatever you find, catch or grow here.",
    '这座岛上的莓币，就从我这儿开始流通啦。来，看看今天有什么要卖的！': "Berry Coins start flowing on this island right here. Come on, let's see what you've got to sell today!",
    '生意比我想的好太多了！这座岛上的好东西，又多又新鲜。': "Business is way better than I expected! This island's goods are plentiful and fresh.",
    '我决定了——不走了！我这就去营地北边把小摊支起来，以后天天都能找我买卖。': "I've decided—I'm staying! I'll set up a stall north of camp right now, so you can trade with me every day.",
    '等岛上再热闹些，我还想盖一间像样的杂货铺呢！': "And once the island gets livelier, I'd love to build a proper store!",
    '卡皮在营地北边摆起了小摊。公告板上也多了新的建设项目！': 'Kapi set up a stall north of camp. New projects appeared on the notice board too!',
    '卡皮的货船靠在北边的码头上了（傍晚 7 点前都在）': "Kapi's boat is docked at the north pier (until 7 PM)",
    '打开背包的「随手做」，做一把石斧': 'Open “Handmade” in your bag and make a stone axe',
    '去营地空地（岛中间偏南）搭帐篷': 'Pitch the tent at the camp clearing (a little south of the middle)',
    '第一堆火': 'First fire', '上岸': 'Ashore', '炊烟': 'Smoke', '码头': 'Pier', '货船': 'Trading boat', '开荒日记': 'Settler’s diary',
    '在「随手做」里做一堆营火（树枝 4、石头 3）': 'Make a campfire under “Handmade” (4 branches, 3 stones)',
    '把营火生在营地中间的石圈里': 'Light it in the stone ring in the middle of camp',
    '天亮了！走出帐篷看看': "It's morning! Step out of the tent",
    '钻进帐篷，在睡袋上睡到天亮': 'Crawl into the tent and sleep on the bedroll until morning',
    '在「随手做」里做简易工作台': 'Make a simple workbench under “Handmade”',
    '把工作台摆在营地的红布条木桩那儿': 'Set it up by the red-ribbon stake at camp',
    '在工作台上做一把铲子': 'Make a shovel at the workbench',
    '做一块公告板，立在营地里': 'Make a notice board and put it up at camp',
    '在公告板的「建设」里建小码头': 'Build the little pier from “Build” on the notice board',
    '等卡皮的货船靠岸（隔天来一次，白天停在码头）': "Wait for Kapi's boat (every other day, docked at the pier by day)",
    '卡皮会决定留在岛上吗？': 'Will Kapi decide to stay?',
    '（……终于靠岸了。小船搁在沙滩上，船底还在往里渗水。）': '(…Finally, land. The boat is stranded on the sand, and water is still seeping in through the hull.)',
    '（岛上一个人也没有，连一条小路都没有。背包里只剩一个卷起来的帐篷包。）': "(There's no one here—not even a path. All that's left in my bag is a rolled-up tent kit.)",
    '（天黑之前，先捡些树枝和石头，到岛中间找块平地把帐篷搭起来吧。）': "(Before dark, I should gather some branches and stones and find a flat spot in the middle of the island to pitch the tent.)",
    '小屋盖好啦？！我收拾一下，明天一早就搬进去！': "My cabin's done?! I'll pack up and move in first thing tomorrow!",
    '公告板上已经贴出我的小屋啦！材料凑齐了就能盖。': 'My cabin is posted on the notice board! It can be built once the materials are ready.',
    '盖好的第二天早上，我就搬进去！': "I'll move in the morning after it's built!",
    '这里真不错……要是能在这儿住下就好了。': "It's lovely here… I wish I could live here.",
    '我去和团子商量一下，把我的小屋贴到公告板上。材料凑齐了就能盖！': "I'll talk it over with Dango and post my cabin on the notice board. Once the materials are ready, it can be built!",
    '再想想': 'Let me think', '一条小船靠在了码头边……有位访客在东边的沙滩上搭起了小帐篷！': 'A little boat pulled up by the pier… a visitor has pitched a small tent on the beach to the east!',
    '你好，你好！我是研究鱼、虫和化石的鹿博士。听卡皮说，这座岛上的新发现一样接一样。': "Hello, hello! I'm Dr. Antler—I study fish, bugs and fossils. Kapi tells me this island has one new find after another.",
    '我想在这里开一座博物馆，把大家找到的东西都好好收藏起来。营地北边那块空地就很合适！': "I'd like to open a museum here and take good care of everything people find. That empty lot north of camp would be perfect!",
    '博物馆的工程我已经贴到公告板上了。建好以后，第一次发现的东西都可以捐进来。': "I've posted the museum project on the notice board. Once it's built, you can donate anything you find for the first time.",
    '看开荒日记上的下一步——黄色的小箭头会指路。': "Check the next step in the Settler's diary—the little yellow arrow points the way.",
    '跳过': 'Skip', '随手做': 'Handmade',
    '不用工作台，蹲在地上就能做的东西。树枝和小石子在地上捡，摇树也会掉树枝；杂草和贝壳随手就能拔、能捡。': 'Things you can make right on the ground, no workbench needed. Pick up branches and pebbles off the ground (shaking trees drops branches too); weeds and shells are easy to gather.',
    '船上地方小，只带了这些。东西卖得多了，说不定卡皮会愿意留在岛上。': "There's not much room on the boat, so this is all he brought. Sell him enough and maybe Kapi will want to stay.",
    '跑船的小买卖，什么都收～': "Just a little trading boat, but I'll buy anything~",
    '卡皮的货船': "Kapi's boat",
    '岛上已经住满了邻居！': 'The island is full of neighbors!', '人气': 'Appeal',
    '这是一座还没有人住过的荒岛。你划着一条漏水的小船漂到了这里，背包里只有一个帐篷包——除此之外，什么都还没有。': "No one has ever lived on this island. You drifted here in a leaky rowboat with nothing but a tent kit in your bag—and other than that, there's nothing here yet.",
    '营地里已经有了帐篷、工作台和公告板，卡皮也在营地北边摆起了小摊。除此之外，岛上的一切都还等着你来建。': "Camp has a tent, a workbench and a notice board, and Kapi has a stall north of camp. Everything else on the island is still waiting for you to build it.",
    '先捡些树枝和石头，在背包的「随手做」里做一把石斧，到营地的空地上搭起帐篷，再生起一堆营火。左上角的「开荒日记」会告诉你下一步。也许会有人看见炊烟，划船过来……': "Pick up some branches and stones, make a stone axe under “Handmade” in your bag, pitch your tent at the camp clearing and light a campfire. The Settler's diary in the top left tells you the next step. Maybe someone will see the smoke and row over…",
    '建好码头以后，卡皮的货船隔一天来一趟，什么都收——岛上的莓币就从他那儿开始。': "Once the pier is built, Kapi's boat comes every other day and buys anything—Berry Coins on the island start with him.",
    '在帐篷里的睡袋上，或者自己家里的床上，就能一觉睡到第二天早上。': 'Sleep on the bedroll in your tent, or a bed in your own home, to skip to the next morning.',
  });

  /* ================= 模式规则（越具体越靠前） ================= */
  // --- 对话 ---
  P('([\\s\\S]+)\\n对了，这个送给你！（获得了(.+)）', '$1\nOh, and this is for you! (Got $2)');
  P('你好呀，你就是新搬来的(.+)吧？我叫(.+)，以后请多关照！', "Hi there! You must be $1, the newcomer? I'm $2. Nice to meet you!");
  P('你好呀，我是(.+)！听说这座岛正一点点建起来，我就搬来了。\\n新房子我很喜欢——以后就是邻居啦，请多关照！', "Hi there, I'm $1! I heard this island was coming together bit by bit, so I moved in.\nI love my new house—we're neighbors now, so let's get along!");
  P('给你！（交出 ' + N + ' 个(.+)）', 'Here you go! (Give $1 × $2)');
  P('太感谢了！这是一点谢礼。（获得了 ' + N + ' 莓币）', "Thank you so much! Here's a little something. (Got $1 coins)");
  P('我去找找看（现有 (\\d+)/(\\d+)）', "I'll go look (have $1/$2)");
  P('我现在特别想要 ' + N + ' 个「(.+)」……你能帮我找来吗？', "Right now I'd really love $1 × $2… Could you find that for me?");
  P('送什么给(.+)？', 'A gift for $1');
  P('哇！(.+)！这是我最喜欢的东西！太谢谢你了！', 'Wow! $1! My favorite! Thank you so much!');
  P('是(.+)呀，谢谢你！我会好好珍惜的。', "Oh, $1! Thank you! I'll treasure it.");
  P('屋里传来均匀的呼吸声……(.+)正在睡觉。', 'You hear slow, steady breathing inside… $1 is asleep.');
  // --- 今日清单 / 成就 ---
  P('今日清单全部完成！连续 (\\d+) 天　\\+' + N + ' 莓币，还收到了(.+)', 'To-do list complete! $1-day streak  +$2 coins, plus a gift: $3');
  P('今日清单全部完成！连续 (\\d+) 天　\\+' + N + ' 莓币', 'To-do list complete! $1-day streak  +$2 coins');
  P('今日清单：(.+)', 'To-do: $1');
  P('成就达成：(.+) ([ⅠⅡⅢ])　\\+' + N + ' 莓币', 'Award earned: $1 $2  +$3 coins');
  P('狼群被赶跑了，牧场一只都没丢！　\\+' + N + ' 莓币', 'The wolves were driven off and not one animal was lost!  +$1 coins');
  P('\\+' + N + ' 莓币', '+$1 coins');
  PN('累计钓到 # 条鱼', 'Catch 1 fish', 'Catch $1 fish in total');
  PN('累计捕到 # 只虫', 'Catch 1 bug', 'Catch $1 bugs in total');
  P('发现 ' + N + ' 种鱼', 'Discover $1 kinds of fish');
  P('发现 ' + N + ' 种虫', 'Discover $1 kinds of bugs');
  PN('向博物馆捐赠 # 件展品', 'Donate 1 exhibit to the museum', 'Donate $1 exhibits to the museum');
  P('摇下 ' + N + ' 个水果', 'Shake down $1 fruits');
  P('获得 ' + N + ' 个木材', 'Collect $1 wood');
  PN('收获 # 次作物', 'Harvest a crop', 'Harvest crops $1 times');
  PN('种下 # 棵花或树', 'Plant 1 flower or tree', 'Plant $1 flowers or trees');
  PN('挖出 # 个宝物', 'Dig up 1 treasure', 'Dig up $1 treasures');
  P('靠出售赚到 ' + N + ' 莓币', 'Earn $1 coins from sales');
  PN('手工制作 # 件物品', 'Craft 1 item', 'Craft $1 items');
  PN('摆放 # 件家具', 'Place 1 piece of furniture', 'Place $1 pieces of furniture');
  PN('完成 # 个居民委托', 'Complete 1 resident request', 'Complete $1 resident requests');
  PN('收获 # 个牧场产品', 'Collect 1 ranch product', 'Collect $1 ranch products');
  PN('赶跑 # 只狼或狐狸', 'Drive off 1 wolf or fox', 'Drive off $1 wolves or foxes');
  P('抚摸牧场动物 ' + N + ' 次', 'Pet ranch animals $1 times');
  P('好感度总和达到 ' + N, 'Reach $1 total friendship');
  PN('完成 # 个建设项目', 'Complete 1 building project', 'Complete $1 building projects');
  P('钓到 ' + N + ' 条鱼', 'Catch $1 fish');
  PN('捕到 # 只虫', 'Catch 1 bug', 'Catch $1 bugs');
  P('砍到 ' + N + ' 个木材', 'Chop $1 wood');
  P('卖出价值 ' + N + ' 莓币的东西', 'Sell $1 coins’ worth of goods');
  PN('和 # 位居民聊聊天', 'Chat with 1 resident', 'Chat with $1 residents');
  PN('送出 # 份礼物', 'Give 1 gift', 'Give $1 gifts');
  P('捡 ' + N + ' 个贝壳、杂草或蘑菇', 'Pick up $1 shells, weeds or mushrooms');
  PN('给 # 棵作物浇水', 'Water 1 crop', 'Water $1 crops');
  PN('做 # 件手工', 'Craft 1 item', 'Craft $1 items');
  PN('清掉 # 个树桩、碎石堆或杂草', 'Clear 1 stump, rubble pile or weed', 'Clear $1 stumps, rubble piles or weeds');
  PN('挖出 # 个树根', 'Dig up 1 root', 'Dig up $1 roots');
  PN('打倒 # 只外星虫', 'Defeat 1 alien bug', 'Defeat $1 alien bugs');
  PN('累计清掉 # 处荒地', 'Clear 1 patch of land', 'Clear $1 patches of land');
  // --- 物品说明 / 名字 ---
  P('田里收获的(.+)。', '$1, fresh from the field.');
  P('种在翻过的土地上。约 ([\\d.]+) 天成熟，浇水更快。', 'Plant in tilled soil. Ripens in about $1 days; faster if watered.');
  P('(.+)种子', '$1 seeds');
  P('盖一间小屋，请(.+)搬到岛上来住。多一位邻居，就多一个可以聊天、送礼、帮忙的朋友。', 'Build a cabin and invite $1 to live on the island. One more neighbor means one more friend to chat with, give gifts to and help out.');
  P('(.+)的小屋', "$1's cabin");
  // --- game.js 提示 ---
  P('背包满了，(.+)掉在了地上', 'Bag full! $1 dropped on the ground');
  P('背包满了！(.+)只好放走了', 'Bag full! $1 had to be let go');
  P('房子扩建完成！现在是 (\\d+)×(\\d+) 的大房间', 'Home expanded! Your room is now $1×$2');
  P('种下了(.+)，3 天后长大', 'Planted: $1. Fully grown in 3 days');
  P('换上了(.+)', 'Now using: $1');
  P('挖到了(.+)！可以捐给博物馆', 'Dug up: $1! The museum would love it');
  P('(.+)开得正好（用铲子可以移栽）', '$1 in full bloom (move it with the shovel)');
  P('(.+)还没成熟（今天浇过水了）', "$1 isn't ripe yet (watered today)");
  P('(.+)还没成熟（浇水可以长得更快）', "$1 isn't ripe yet (water it to grow faster)");
  P('做好了：(.+)', 'Crafted: $1');
  P('(.+?) 建好了！', '$1 is built!');
  P('(.+?) 建好了！(.+)', '$1 is built! $2');
  P('钓到了(.+)！', 'You caught: $1!');
  P('抓到了(.+)！', 'You caught: $1!');
  P('价值 ' + N + ' 莓币', 'Worth $1 coins');
  // --- 操作提示（尽量短） ---
  P('和(.+)说话', 'Talk to $1');
  P('进入(.+)', 'Enter $1');
  P('(.+)的帐篷', "$1's tent");
  P('(.+)的家', "$1's home");
  P('收获(.+)', 'Harvest $1');
  P('(.+)（生长中）', '$1 (growing)');
  P('捡起(.+)', 'Pick up $1');
  P('使用 / 收起(.+)', 'Use / put away $1');
  P('收起(.+)', 'Put away $1');
  P('往食槽里放饲料（(\\d+)/(\\d+)）', 'Fill trough ($1/$2)');
  P('给(.+)剪羊毛', 'Shear $1');
  P('给(.+)挤奶', 'Milk $1');
  P('(.+)（今天摸过了）', '$1 (petted today)');
  P('摸摸(.+)', 'Pet $1');
  P('狼群来袭 ×(\\d+)', 'Wolf raid ×$1');
  P('(.+) \\(([A-Z])\\)', '$1 ($2)');
  // --- mobs.js ---
  P('牧场的食槽空了，有 (\\d+) 只动物今天没吃饱（饿着肚子不出产品）', 'The ranch trough is empty—$1 of your animals went hungry today (hungry animals produce nothing)');
  P('牧场住满了（最多 (\\d+) 只）', 'The ranch is full (max $1 animals)');
  P('(.+)「(.+)」来到了牧场！记得往食槽里放饲料', '$1 “$2” has joined the ranch! Remember to put feed in the trough');
  P('食槽已经满了（(\\d+) 份，够 (\\d+) 只动物吃 (\\d+) 天）', 'The trough is already full ($1 portions: enough for $2 animals for $3 days)');
  P('食槽里还有 (\\d+) 份。手上没有饲料——杂货铺有卖，杂草和农作物也能倒进去', 'The trough has $1 portions left. You have no feed on hand—the store sells it, and weeds or crops work too');
  P('倒进了 (\\d+) 份(.+)。食槽 (\\d+)/(\\d+)，够吃 (\\d+) 天', 'Added $1 × $2. Trough $3/$4: enough for $5 days');
  P('(.+) 已经送回牧场了', '$1: safely back at the ranch');
  P('(.+) 被你从狼穴救回来了', '$1: rescued from the wolf cave!');
  P('洞里堆着：(.+)。狐狸缩在最里面，假装不关它的事。', 'Piled up in the den: $1. The fox huddles at the back, pretending this has nothing to do with it.');
  P('洞里堆着：(.+)。', 'Piled up in the den: $1.');
  P('留下一个(.+)给它', 'Leave it one $1');
  P('洞里伸出一只爪子，飞快地把水果扒了进去（再喂 1 次也许能和它交朋友）', 'A paw darts out of the den and whisks the fruit inside (1 more treat and you might be friends)');
  P('洞里伸出一只爪子，飞快地把水果扒了进去（再喂 (\\d+) 次也许能和它交朋友）', 'A paw darts out of the den and whisks the fruit inside ($1 more treats and you might be friends)');
  P('洞口的草堆上蜷着(.+)，看见你来了直往你身上蹭。狼群在洞里睡得正香。', 'Curled up on the straw by the entrance: $1—nuzzling up to you the moment you arrive. The wolves are sound asleep inside.');
  P('可以领养一只牧羊犬。它会赶走溜进牧场的狐狸，狼群来的时候也会帮你一起守。领养费 ' + N + ' 莓币。', 'You can adopt a sheepdog. It will chase off foxes that sneak into the ranch and help you hold the line when the wolves come. Adoption fee: $1 coins.');
  P('(\\S+[！，]) (.+) 得救了', '$1 $2 is safe!'); // 前半句见 exact（抓住尾巴 / 挨了一下 / 松了口 / 弹弓塔打中）
  P('(\\S+[！，]) (.+) 抢回来了', '$1 Got back: $2');
  P('手还麻着呢，再等 (\\d+) 秒', 'Your hands are still tingling. Wait $1 more sec');
  P('狐狸叼起(.+)就跑！快追！', 'The fox grabbed $1 and ran! After it!');
  P('狐狸把(.+)叼进了森林……去南边森林的狐狸洞找找看', 'The fox carried $1 off into the forest… look for the fox den in the southern forest');
  P('狐狸叼着(.+)跑进了森林……东西应该藏在南边森林的狐狸洞里', "The fox ran into the forest with $1… it's probably stashed in the fox den down south");
  P('狐狸朋友给你带来了(.+)', 'Your fox friend brought you a gift: $1');
  P('狼群叼走了 (\\d+) 只动物。等天亮去南边森林深处的狼穴，可以把它们救回来', 'The wolves carried off $1 of your animals. At daybreak, head to the wolf cave deep in the southern forest to rescue them');
  P('昨晚狼群趁你不在溜进了牧场（门没关），叼走了(.+)。去南边森林深处的狼穴把它们救回来吧', 'Last night the wolves slipped into the ranch while you were away (the gate was open) and carried off $1. Go rescue them from the wolf cave deep in the southern forest');
  P('嗷呜——狼群下山了，今晚要来 (\\d+) 波！（挥工具能赶跑它们，弹弓塔和陷阱会帮忙）', 'Awoooo—the wolves are coming down, $1 waves of them tonight! (Swing a tool to drive them off; slingshot towers and traps will help)');
  P('第 (\\d+) 波狼群来了！', 'Wolf wave $1 is here!');
  P('乌鸦被赶跑了，菜地一棵都没少！　\\+' + N + ' 莓币', 'The crows were driven off and not a single crop was lost!  +$1 coins');
  P('野猪被赶跑了，菜地一棵都没少！　\\+' + N + ' 莓币', 'The boars were driven off and not a single crop was lost!  +$1 coins');
  P('乌鸦啄掉了 (\\d+) 棵菜。在菜地边摆上稻草人、火把或弹弓塔，下次就不怕了', "The crows pecked up $1 of your crops. Set up a scarecrow, torches or a slingshot tower by the field and you'll be ready next time");
  P('野猪拱掉了 (\\d+) 棵菜。在菜地边摆上稻草人、火把或弹弓塔，下次就不怕了', "The boars rooted up $1 of your crops. Set up a scarecrow, torches or a slingshot tower by the field and you'll be ready next time");
  P('第 (\\d+)/(\\d+) 波 · 狼 ×(\\d+)', 'Wave $1/$2 · Wolves ×$3');
  P('乌鸦偷菜 ×(\\d+)', 'Crows ×$1');
  P('野猪偷菜 ×(\\d+)', 'Boars ×$1');
  P('一只狼叼起了(.+)！快追上去打它！', 'A wolf grabbed $1! Chase it down and whack it!');
  P('(.+)被叼回狼穴了……', '$1 was carried off to the wolf cave…');
  // --- ui.js ---
  P('第(\\d+)年 ([春夏秋冬])(\\d+)日', 'Year $1, $2 $3');
  P('第(\\d+)年', 'Year $1');
  P('([春夏秋冬]) (\\d+)日', '$1 $2');
  P('(\\d+)点–(\\d+)点', '$1:00–$2:00');
  P('已捕获 (\\d+) 次', 'Caught $1 times');
  P('家里的柜子里存着 (\\d+) 种东西，回家后可以在这里取。', 'You have $1 kinds of items stored at home. Head home to take them out here.');
  P('现在的房间：(\\d+) × (\\d+) 格', 'Current room: $1 × $2 tiles');
  P('扩建成 (\\d+) × (\\d+) 格', 'Expand to $1 × $2 tiles');
  P('哦哦！你带来了 1 件馆里没有的东西！愿意捐给博物馆吗？', "Oh my! You've brought something the museum doesn't have! Would you care to donate it?");
  P('哦哦！你带来了 (\\d+) 件馆里没有的东西！愿意捐给博物馆吗？', "Oh my! You've brought $1 things the museum doesn't have! Would you care to donate them?");
  P('捐赠 (\\d+) 件', 'Donate $1');
  P('捐赠了 1 件展品，获得感谢金 ' + N + ' 莓币', 'Donated 1 exhibit and received $1 coins as thanks');
  P('捐赠了 (\\d+) 件展品，获得感谢金 ' + N + ' 莓币', 'Donated $1 exhibits and received $2 coins as thanks');
  P('馆藏 (\\d+) / (\\d+)', 'Collection $1 / $2');
  P('(.+) 的留言', 'A note from $1');
  P('要先建好：(.+)', 'Build first: $1');
  P('已经建好 (\\d+) / (\\d+) 个项目。材料放在背包或家里的储物柜都算数。', '$1 / $2 projects built. Materials in your bag or in home storage both count.');
  P('岛上现在有 1 位居民。在公告板的「建设」里盖好小屋，就会有新邻居搬来（一共 (\\d+) 位）。', 'The island has 1 resident so far. Build cabins from “Build” on the notice board and new neighbors will move in ($1 in all).');
  P('岛上现在有 (\\d+) 位居民。在公告板的「建设」里盖好小屋，就会有新邻居搬来（一共 (\\d+) 位）。', 'The island has $1 residents so far. Build cabins from “Build” on the notice board and new neighbors will move in ($2 in all).');
  P('好感 （(\\d+)/(\\d+)）　活动时间 (\\d+)点–(\\d+)点', 'Friendship ($1/$2)  Active $3:00–$4:00');
  P('（(\\d+)/(\\d+)）　活动时间 (\\d+)点–(\\d+)点', '($1/$2)  Active $3:00–$4:00');
  P('（满）　活动时间 (\\d+)点–(\\d+)点', '(max)  Active $1:00–$2:00');
  P('每天零点换一张新的清单，做完一件就有奖励。下一张大约 (\\d+) 分钟后送到（岛上时间还有 (\\d+) 小时 (\\d+) 分）。', 'A new list arrives every midnight, and each task you finish earns a reward. Next list in about $1 min ($2 h $3 min of island time left).');
  P('已经连续完成 (\\d+) 天。连续天数越多奖励越高，还会送一件家具或墙纸地板。', '$1-day streak so far. The longer your streak, the bigger the bonus—plus a piece of furniture, wallpaper or flooring.');
  P('食槽 (\\d+)/(\\d+)（够吃 (\\d+) 天）', 'Trough $1/$2 ($3 days of feed)');
  P('守住 (\\d+) 次', 'Raids repelled: $1');
  P('(.+) 在南边森林最深处的狼穴（白天去接）。(.+) 在南边森林的狐狸洞。', '$1: in the wolf cave at the far end of the southern forest (fetch by day). $2: in the fox den in the southern forest.');
  P('(.+) 在南边森林最深处的狼穴（白天去接）。', '$1: in the wolf cave at the far end of the southern forest (fetch by day).');
  P('(.+) 在南边森林的狐狸洞。', '$1: in the fox den in the southern forest.');
  P('· 图鉴 (\\d+)', '· Catalog $1');
  // --- 从零开荒 / 访客 ---
  P('捡树枝 (\\d+)/3、石头 (\\d+)/2（按互动键）', 'Pick up branches $1/3, stones $2/2 (Interact)');
  P('用石斧砍树，攒木材 (\\d+)/6', 'Chop trees with the stone axe: wood $1/6');
  P('再做钓竿、捕虫网、浇水壶 (\\d+)/3', 'Then a rod, a bug net and a watering can $1/3');
  P('把东西卖给卡皮 ' + N + '/' + N, 'Sell goods to Kapi $1/$2');
  P('卡皮把公告板上记着的清单奖励兑成了莓币：\\+' + N + ' 莓币', 'Kapi paid out the list rewards written on the notice board: +$1 coins');
  P('你好呀！我叫(.+)。在海上就听说这座岛越来越热闹了，就划船过来看看。', "Hi there! I'm $1. Out at sea I heard this island was getting livelier, so I rowed over to see.");
  P('对了，我一直想要一样「(.+)」。要是你能帮我找来，我就下定决心搬过来！', "Oh, there's one kind of thing I've always wanted: “$1”. If you could find me one, I'd make up my mind to move here!");
  P('要是能有一样「(.+)」就好了……我会在这儿待到明天。', "If only I had something from “$1”… I'll be here until tomorrow.");
  P('咦，你带着(.+)！可以送给我吗？', "Oh, you have $1! Could I have it?");
  P('送给(.+)', 'Give it to $1');
  P('哇——(.+)！谢谢你！我决定了，就住在这座岛上！', "Wow—$1! Thank you! I've decided: I'm going to live on this island!");
  P('公告板上多了「(.+)的小屋」', "“$1's cabin” is now on the notice board");
  P('(.+)又划着小船回来了，还在码头东边的沙滩上露营。', '$1 rowed back and is camping on the beach east of the pier again.');
  P('(.+)正在码头东边的沙滩上露营。小屋盖好的第二天早上，就会搬进来。', '$1 is camping on the beach east of the pier and will move in the morning after their cabin is built.');
  P('(.+)正在码头东边的沙滩上露营，想要一样「(.+)」。', '$1 is camping on the beach east of the pier and wishes for something from “$2”.');
  P('再热闹一点，也许会有新的访客坐船来（人气 (\\d+)/(\\d+)）。盖新建筑、种花、在外面摆家具都能让人气变高。', 'A little livelier and a new visitor may come by boat (appeal $1/$2). New buildings, flowers and outdoor furniture all raise appeal.');
  P('岛上现在有 1 位居民。岛上越热闹，越会有访客坐船来；帮访客实现心愿、盖好小屋，就会有新邻居搬来（一共 (\\d+) 位）。', 'The island has 1 resident so far. The livelier the island, the more visitors come by boat; grant a visitor’s wish and build their cabin, and a new neighbor moves in ($1 in all).');
  P('岛上现在有 (\\d+) 位居民。岛上越热闹，越会有访客坐船来；帮访客实现心愿、盖好小屋，就会有新邻居搬来（一共 (\\d+) 位）。', 'The island has $1 residents so far. The livelier the island, the more visitors come by boat; grant a visitor’s wish and build their cabin, and a new neighbor moves in ($2 in all).');

  /* ================= 一个行动键 / 工具腰带 / 自由摆放 ================= */
  Object.assign(exact, {
    '砍树得木材。': 'Chops trees for wood.',
    '敲石头、挖发光的地面、翻土。': 'Breaks rocks, digs glowing spots, turns soil.',
    '旧的': 'Old', '结实的': 'Sturdy', '精良的': 'Fine',
    '旧斧头': 'Old axe', '结实的斧头': 'Sturdy axe', '精良的斧头': 'Fine axe',
    '旧铲子': 'Old shovel', '结实的铲子': 'Sturdy shovel', '精良的铲子': 'Fine shovel',
    '旧钓竿': 'Old fishing rod', '结实的钓竿': 'Sturdy fishing rod', '精良的钓竿': 'Fine fishing rod',
    '旧捕虫网': 'Old bug net', '结实的捕虫网': 'Sturdy bug net', '精良的捕虫网': 'Fine bug net',
    '旧浇水壶': 'Old watering can', '结实的浇水壶': 'Sturdy watering can', '精良的浇水壶': 'Fine watering can',
    '你自己带来的': 'you brought one yourself', '团子会带来': 'Dango will bring one', '卡皮会带来': 'Kapi will bring one',
    '卷起来的帐篷。找一块 3 格宽的空地搭起来。': 'A rolled-up tent. Pitch it on any clear spot 3 tiles wide.',
    '一捆树枝加一圈石头。放在哪儿都能生起来。': 'A bundle of branches and a ring of stones. Light it anywhere.',
    '工作台': 'Workbench', '木头钉成的工作台。放在哪儿都行。': 'A workbench nailed together from wood. Put it anywhere.',
    '一块木牌子。放在哪儿都行。': 'A wooden notice board. Put it anywhere.',
    '铺路砖': 'Paving stone', '铺在地上的石砖。长按可以撬起来。': 'Stone pavers for the ground. Hold the button to lift one back up.',
    '栅栏': 'Fence', '一节木栅栏，挨着摆会自动连起来。狼和野猪过不去，长按可以收起来。': 'A section of wooden fence. Pieces placed side by side join up. Wolves and boars can’t get through; hold the button to pick it up.',
    '铺在帐篷里的睡袋。对着它按行动键，就能一觉睡到天亮。': 'A sleeping bag in the tent. Press the action button facing it to sleep until morning.',
    '在快捷栏选中家具，对着空地按行动键就能摆出来。': 'Pick furniture in the hotbar and press the action button at an empty spot to place it.',
    '不想要的家具，对着它长按行动键就能收起来。': 'Don’t want a piece of furniture? Hold the action button facing it to pick it up.',
    '走到果树前按 行动键 摇树，摘几个水果': 'Face a fruit tree and press the action button to shake down some fruit',
    '对着没果子的大树按住 行动键 砍木材；对着石头按能敲出石头': 'Hold the action button at a big tree without fruit to chop wood; press it at a rock to get stone',
    '对着水里的鱼影按 行动键 抛竿，浮标下沉时再按一次': 'Press the action button facing a fish shadow to cast; press again when the bobber sinks',
    '靠近虫子按 行动键 挥网': 'Get close to a bug and press the action button to swing the net',
    '在快捷栏选中种子，对着草地按 行动键 种下，再按一次浇水': 'Pick seeds in the hotbar, press the action button at grass to plant, press again to water',
    '还没有家呢——先找块空地把帐篷搭起来吧': 'No home yet — find a clear spot and pitch your tent first',
    '别挡住门口': 'Don’t block the doorway', '这里要留着走路': 'Keep this spot clear for walking',
    '这样会把路堵死——留个口子吧': 'That would wall off the way — leave a gap',
    '帐篷要搭在外面': 'The tent goes outside', '这里不够宽——帐篷要一块 3×2 的空地': 'Not enough room — the tent needs a clear 3×2 spot',
    '帐篷门口要留出走路的地方': 'Leave room to walk in front of the tent door',
    '种子要种在空的草地或翻过的土上': 'Seeds go on empty grass or tilled soil',
    '铺路砖要铺在空的草地或沙地上': 'Paving goes on empty grass or sand',
    '你已经有住的地方了': 'You already have a place to live', '搭帐篷': 'Pitch tent', '这个要放在外面': 'This goes outside',
    '敲锣': 'Ring gong', '赶走它': 'Shoo it', '捕虫': 'Catch bug', '钓鱼': 'Fish', '收竿': 'Reel in', '快收竿！': 'Reel in now!',
    '浇水': 'Water', '砍树': 'Chop', '敲石头': 'Break rock', '挖宝': 'Dig', '出门': 'Go out', '看看': 'Look', '我的帐篷': 'My tent',
    '小树苗': 'Sapling', '小芽正在努力长大（长按可以移栽）': 'The sprout is growing as fast as it can (hold to dig it up)',
    '石头（今天敲完了）': 'Rock (done for today)', '看看喷泉': 'Look at the fountain', '看看空地': 'Look at the lot',
    '门在下面中间（长按可以收起帐篷）': 'The door is at the bottom middle (hold to pack up the tent)',
    '翻过的土': 'Tilled soil', '长按可以恢复成原来的地面': 'Hold to turn it back into plain ground',
    '腰带上已经有一把一样好的了': 'Your belt already has one at least this good',
    '铲子钝了，没敲下来': 'Dull shovel — nothing came off',
    '长按收起': 'hold to pick up', '钝了，到工作台修理': 'dull, repair at the workbench',
    '帐篷收起来了，里面的东西都还在。找块空地重新搭吧。': 'Tent packed up — everything inside is safe. Find a clear spot and pitch it again.',
    '这个送你——我多带了一根钓竿和一张捕虫网，都是旧的，不过还能用。水里有鱼影就甩一竿，看见虫子就挥一网！': 'These are for you — I brought a spare fishing rod and bug net. They’re old, but they work. Cast at fish shadows in the water and swing at any bug you see!',
    '船上还有我爷爷的旧工作台和一块公告板，我帮你摆在营火边上啦。工具钝了就在工作台上修，攒够材料还能换更好的。': 'My boat also had Grandpa’s old workbench and a notice board, so I set them up by your campfire. Repair dull tools at the workbench — and with enough materials you can upgrade them.',
    '公告板上写着岛上要建的东西。先修一座小码头吧！我有个跑船做买卖的朋友叫卡皮，有了码头他就能靠岸。': 'The notice board lists what the island needs. Let’s build a little pier first! My friend Kapi runs a trading boat — with a pier, he can dock here.',
    '团子在你的帐篷旁边搭起了她的帐篷。腰带上多了钓竿和捕虫网。': 'Dango pitched her tent next to yours. A fishing rod and bug net are now on your belt.',
    '见面礼：一把旧浇水壶，还有五包芜菁种子。选中种子对着草地按一下就种好了，每天浇浇水，长得更快！': 'A welcome gift: an old watering can and five packs of turnip seeds. Pick the seeds and press once at grass to plant; water every day and they grow faster!',
    '腰带上多了一把旧浇水壶': 'An old watering can is now on your belt',
    '找块空地，把帐篷搭起来': 'Find a clear spot and pitch your tent',
    '在快捷栏选中帐篷包，面对一块 3×2 格的空地按行动键。搭在哪儿都行。': 'Pick the tent kit in the hotbar and press the action button facing a clear 3×2 spot. Anywhere is fine.',
    '在帐篷附近生一堆营火': 'Light a campfire near your tent',
    '选中营火，对着空地按行动键。以后长按就能挪地方。': 'Pick the campfire and press the action button at an empty spot. Hold the button later to move it.',
    '炊烟飘得很远……四处走走看': 'The smoke drifts far… take a look around',
    '白天在营火附近转转，说不定会有人来。': 'Wander near the campfire during the day — someone might show up.',
    '钻进帐篷，睡到天亮': 'Crawl into your tent and sleep until morning',
    '面对帐篷门按行动键进去，对着睡袋再按一下。': 'Face the tent door and press the action button to go in, then press it at the sleeping bag.',
    '材料够了！去公告板建小码头': 'Materials ready! Build the pier at the notice board',
    '为小码头攒材料：木材、石头、树枝': 'Gather wood, stone and branches for the pier',
    '公告板的「建设」页写着要多少。砍树得木材，敲石头得石头，树下能捡到树枝。': 'The Build page of the notice board shows how much. Chop trees for wood, break rocks for stone, and pick up branches under trees.',
    '卡皮的货船靠岸了，去码头打个招呼': 'Kapi’s boat has docked — go say hi at the pier',
    '等卡皮的货船靠岸（隔天来一次）': 'Wait for Kapi’s boat (it comes every other day)',
    '码头建好的第二天起，卡皮隔一天来一趟，白天停在北边的码头。': 'From the day after the pier is built, Kapi visits every other day and moors at the north pier during the day.',
    '鱼、虫、水果、种出来的菜都能卖。卖得够多，卡皮也许会留下来摆摊。': 'Fish, bugs, fruit and crops all sell. Sell enough and Kapi might stay and open a stall.',
    '（岛上一个人也没有，连一条小路都没有。腰上挂着一把旧斧头和一把旧铲子，背包里只有帐篷和一捆生火的东西。）': '(Not a soul here, not even a path. An old axe and an old shovel hang from my belt; my bag holds just a tent and a bundle for a fire.)',
    '（天黑之前，找块平地把帐篷搭起来，再生一堆火吧。）': '(Before dark, I should find a flat spot for the tent and light a fire.)',
    '去公告板看看': 'Open the notice board', '腰带上的工具': 'Tools on your belt', '还没有': 'Not yet',
    '地摊上只摆得下这些。在公告板的「建设」里把杂货铺盖起来，就有家具、墙纸、花种和牧场用品了。': 'This is all the stall can hold. Build the general store from the Build page of the notice board for furniture, wallpaper, flower seeds and ranch supplies.',
    '牧场用品': 'Ranch supplies',
    '砍倒一棵树要 4 下': 'Fells a tree in 4 hits', '砍倒一棵树要 3 下': 'Fells a tree in 3 hits', '砍倒一棵树要 2 下': 'Fells a tree in 2 hits',
    '每块石头每天能敲 4 下': '4 strikes per rock per day', '每块石头每天能敲 6 下，更容易敲出铁矿': '6 strikes per rock per day, iron comes up more often', '每块石头每天能敲 8 下，最容易敲出铁矿和金矿': '8 strikes per rock per day, best odds for iron and gold',
    '普通的收竿时机': 'Normal reel-in window', '收竿时机宽一些，稀有的鱼更常见': 'Wider reel-in window, rare fish more common', '收竿时机最宽，稀有的鱼最常见': 'Widest reel-in window, rare fish most common',
    '要贴得很近才能网到': 'You have to get very close', '网够得远一些': 'Reaches a bit farther', '网够得最远': 'Reaches the farthest',
    '一次浇 1 格': 'Waters 1 tile', '一次浇面前一排 3 格': 'Waters a row of 3 tiles ahead', '一次浇面前 3×3 一片': 'Waters a 3×3 patch ahead',
    '钝了：砍树要多砍一倍': 'Dull: trees take twice the hits', '钝了：一半的时候敲不下东西': 'Dull: half the strikes yield nothing', '钝了：收竿时机变短': 'Dull: shorter reel-in window', '钝了：网够不远': 'Dull: short reach', '钝了：只能浇 1 格': 'Dull: waters only 1 tile',
    '修理': 'Repair', '升级': 'Upgrade', '已经是最好的一档了': 'Already the best tier',
    '工具挂在腰带上，用久了会钝。钝了还能用，只是费劲；在这里修好或者换成更好的。': 'Tools hang on your belt and get dull with use. Dull tools still work, just worse — repair or upgrade them here.',
    '铺路砖铺在地上，栅栏挨着摆会连起来。长按就能收起。': 'Paving goes on the ground; fences placed side by side join up. Hold the button to pick them up.',
    '用收集到的材料制作家具。': 'Craft furniture from the materials you collect.',
    '把防御设施摆在菜地和牧场边上：拿在手里能看到作用范围，长按可以收起来。': 'Put defenses by your fields and the ranch: hold one to see its range; hold the button to pick it up.',
    '建造': 'Build',
    '这是一座还没有人住过的荒岛。你划着一条漏水的小船漂到了这里，腰上挂着一把旧斧头和一把旧铲子，背包里只有一个帐篷包和一捆生火的东西。': 'Nobody has ever lived on this island. You drifted here in a leaky little boat with an old axe and an old shovel on your belt, and just a tent kit and a campfire bundle in your bag.',
    '找块空地搭起帐篷，在旁边生一堆营火，睡一觉。也许会有人看见炊烟，划船过来……左上角的绿色卡片只写一行建议，点一下能看详细说明。': 'Pitch your tent on any clear spot, light a campfire beside it and get some sleep. Maybe someone will see the smoke and row over… The green card at the top left shows one suggestion; tap it for details.',
    '：行动键——看面前是什么就做什么：说话、捡东西、收获、浇水、摇树、砍树、敲石头、捕虫、钓鱼、进门、放下选中的东西。按住可以连着砍、敲、浇。': ': action button — does whatever fits what you face: talk, pick up, harvest, water, shake, chop, break rocks, catch bugs, fish, open doors, place the selected item. Hold it to keep chopping, breaking or watering.',
    '长按行动键：把自己摆的家具、营火、工作台、公告板、栅栏、铺路砖、花和帐篷收起来，换个地方再摆。': 'Hold the action button: pick up furniture, campfires, the workbench, the notice board, fences, paving, flowers and your tent that you placed, then put them somewhere else.',
    '或滚轮：选快捷栏（只放种子、家具这些要用掉或摆出来的东西）': 'or wheel: pick a hotbar slot (only things you use up or place, like seeds and furniture)',
    '铺路': 'Pave', '还没有——': 'Not yet — ',
    '选中种子对着草地按一下：翻土、播种一次完成。每天浇水，熟了再按一下收获。水果和树苗也能直接种在草地上。': 'Pick seeds and press once at grass: tilling and planting in one go. Water daily, then press again to harvest when ripe. Fruit and saplings can be planted straight into grass too.',
    '公告板的「建设」里列着所有能建的东西和要用的材料。斧头砍树出木材；铲子敲石头出石头、黏土和铁矿。': 'The Build page of the notice board lists everything you can build and what it costs. The axe gets wood from trees; the shovel gets stone, clay and iron from rocks.',
    '种了菜就会招来偷吃的：白天是乌鸦，傍晚和夜里是野猪。对着它们按行动键能赶走；在工作台的「防御」里做稻草人、火把、荆棘陷阱和弹弓塔，「建造」里做栅栏，野猪和狼会绕着栅栏走。': 'Crops attract thieves: crows by day, boars in the evening and at night. Press the action button at them to shoo them away; craft scarecrows, torches, thorn traps and slingshot towers under Defense at the workbench, and fences under Build — boars and wolves walk around fences.',
    '五样工具挂在腰带上（左上角那一排），不占背包，也不用切换：面对树就砍，面对石头就敲，面对水就钓。工具有旧的、结实的、精良的三档，用久了会钝；在工作台的「工具」页修理或升级。': 'Your five tools hang on your belt (the row at the top left). They take no bag space and never need switching: face a tree to chop, a rock to break it, water to fish. Tools come in three tiers — Old, Sturdy, Fine — and get dull with use; repair or upgrade them on the Tools page of the workbench.',
    '只有一个行动键（空格，触屏是右下角的大按钮）：面前是什么，就做什么。': 'There is just one action button (Space, or the big button at the bottom right on touch screens): it does whatever fits what you face.',
  });
  // --- 通用拆分（必须放最后） ---
  P('(.+?) · (.+)', '$1 · $2');
  P('· (.+)', '· $1');
  P('(.+?)、(.+)', '$1, $2');
  P('(.+)「(.+)」', '$1 “$2”');
  P('(.+) (\\d+)/(\\d+)', '$1 $2/$3');
  P('(.+?) ?×(\\d+)', '$1 ×$2');
  P('\\+(\\d+) (.+)', '+$1 $2');

  // --- 一个行动键 / 工具腰带（放在最前面：比通用的「X的Y」先匹配） ---
  const P0 = (re, rep) => pat.unshift([re, rep]);
  P0('还没有(.+?)——(.+?)。', 'No $1 yet — $2.');
  P0('还没有——(.+?)。', 'Not yet — $1.');
  P0('(.+)钝了——还能用，就是费劲。到工作台修一修吧。', 'Your $1 is dull — it still works, just harder. Repair it at the workbench.');
  P0('(.+)有点钝了', 'Your $1 is getting dull');
  P0('(.+)修好了，又跟新的一样', '$1 repaired — good as new');
  P0('换成了(.+)！', 'Upgraded to $1!');
  P0('耐久 (\\d+)/(\\d+)', 'Durability $1/$2');
  P0('升级成(.+)', 'Upgrade to $1');
  P0('收好了(.+)', 'Put away: $1');
  P0('种下(?![了 ])(.+)', 'Plant $1');
  P0('放下(.+)', 'Place $1');
  P0('换上(?!了)(.+)', 'Use $1');
  P0('(.+)（今天浇过了）', '$1 (watered today)');
  P0('(.+)开得正好（长按可以移栽）', '$1 in full bloom (hold to dig it up)');
  P0('(.+)（长按可以收起来）', '$1 (hold to pick it up)');
  P0('浇了 (\\d+) 棵', 'Watered $1');
  P0('卖东西给卡皮 ' + N + '/' + N, 'Sell to Kapi $1/$2');
  P0('攒材料：(.+)', 'Gathering for: $1');
  P0('材料齐了！去公告板建(.+)', 'Materials ready! Build $1 at the board');
  P0('再看看：(.+)', 'Also: $1');

  /* ---------- 开荒 ---------- */
  Object.assign(exact, {
    '树根': 'Root', '从树桩底下挖出来的老树根，盘根错节，做家具和防御都特别结实。': 'An old root dug out from under a stump. Gnarled and tough, great for furniture and defenses.',
    '碎石': 'Rubble', '碎石堆里扒出来的小石块，三块能拼成一块石头。': 'Small stones raked out of a rubble pile. Three make one stone.',
    '树根凳': 'Root stool', '整块老树根削平的小凳子，坐上去稳稳当当。': 'A stool cut flat from one old root. Rock solid.',
    '树根茶几': 'Root tea table', '用树根盘成的矮茶几，纹路一圈一圈的。': 'A low table woven from roots, with rings in the grain.',
    '树根灯': 'Root lamp', '树根托着一盏小灯，晚上暖暖的。': 'A little lamp held up by roots. Warm at night.',
    '树根拒马': 'Root barricade', '一排削尖的树根。狼和野猪过不去，外星人钻过去会慢得像在爬。长按可以收起来。': 'A row of sharpened roots. Wolves and boars can’t pass; aliens crawl through at a snail’s pace. Hold to pick it up.',
    '挖树根': 'Dig out root', '扒开碎石堆': 'Clear rubble',
    '刚上岛': 'Newcomer', '拓荒新手': 'Rookie clearer', '清地好手': 'Land tidier', '开荒能手': 'Skilled clearer', '拓荒队长': 'Clearing captain',
    '荒地克星': 'Wilds breaker', '开荒达人': 'Clearing expert', '大地之友': 'Friend of the land', '开荒传说': 'Clearing legend', '岛主': 'Island lord',
    '开荒': 'Clearing', '开荒等级': 'Clearing level',
    '砍完树留下的树桩会挡路：对着它按住行动键，用斧头或铲子挖两三下，就能把树根整个拔出来，地就空出来了。营火生起来以后，岛上每天还会冒出长满青苔的老树桩和碎石堆。挖树根、扒碎石、拔杂草都算「开荒」，清得越多开荒等级越高，每升一级都有奖励。树根能在工作台做树根凳、树根灯和挡外星人的树根拒马。': 'Stumps left after chopping get in the way: hold the action button at one and dig two or three times with the axe or shovel to pull the whole root out and free the land. Once your campfire is lit, mossy old stumps and rubble piles pop up around the island every day. Digging roots, clearing rubble and pulling weeds all count as Clearing; the more you clear, the higher your clearing level, with a reward at each level. Roots make root stools, root lamps and root barricades that hold off aliens at the workbench.',
    '开荒': 'Clear', '建造': 'Build', '守岛': 'Defend', '变强': 'Grow',
    '砍树、挖树根、敲石头、拔草，清出空地，攒材料': 'Chop trees, dig roots, break rocks, pull weeds. Clear land, gather materials',
    '工作台做工具、家具和炮塔；公告板盖房子、修码头': 'Make tools, furniture and towers at the workbench; build houses and the pier from the board',
    '外星虫会来偷袭：拳头加炮塔打回去，掉晶体和经验': 'Alien bugs raid the island: punch them and let towers shoot. They drop crystals and XP',
    '升级、选能力卡、开荒等级提升、新邻居搬来——再去开更大的荒': 'Level up, pick power cards, raise your clearing level, welcome new neighbors, then clear even more',
    '每天 3 分钟：看左上角「清单」做 3 件小事 → 清几个树桩和碎石堆 → 守住一波外星虫。': '3 minutes a day: do the 3 tasks on the To-do card (top left) → clear a few stumps and rubble piles → hold off a wave of alien bugs.',
    '挖树桩、扒碎石堆、拔杂草都算开荒。': 'Digging stumps, clearing rubble and pulling weeds all count.',
    '整座岛都被你收拾得干干净净。': 'You have tidied up the whole island.',
    '下一级奖励': 'Next reward', '满级！': 'Max level!', '今天的清单全部完成！': 'All done for today!',
    '砍树得木材，铲子敲石头得石头和铁矿，挖树根得树根。': 'Chop trees for wood, break rocks with the shovel for stone and iron, dig stumps for roots.',
    '对着树桩按住 行动键 把树根挖出来，地就空出来了': 'Hold the action button at a stump to dig out the root and free up the land',
  });
  pat.unshift(
    ['树根底下缠着(.+)！', 'Tangled in the roots: $1!'],
    ['开荒 Lv' + N + ' · (.+)　奖励：(.+)', 'Clearing Lv$1 · $2  Reward: $3'],
    ['开荒 Lv' + N + ' · (.+)', 'Clearing Lv$1 · $2'],
    ['开荒 Lv' + N + '！', 'Clearing Lv$1!'], ['(.+) · 奖励：(.+)', '$1 · Reward: $2'],
    ['奖励：(.+)', 'Reward: $1'],
    ['开荒等级 Lv' + N + ' · (.+)', 'Clearing level Lv$1 · $2'],
    ['再清 ' + N + ' 处升到 Lv' + N, '$1 more to reach Lv$2']);
  BI.I18N = { en: { exact, pat } };
})();
