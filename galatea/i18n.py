# Galatea 发布页的四语文案。key 是中文原文（页面里一整段文字或一个 alt），值是 en / ja / ko。
# 日文、韩文为初稿，未经母语审校。yeule 的引文保持中文原样，不另译。
T = {
 '让你心里的 TA，睁开眼睛。': ("Let the one in your heart open their eyes.", "心の中のあの子に、目をひらかせよう。", "마음속의 그 아이가 눈을 뜨도록."),
 '给个参考': ("Give a reference", "参考を見せる", "참고를 보여주기"),
 '用图片或文字，描绘你心中的 TA。': ("Show a picture, or describe who you imagine.", "画像や言葉で、心の中のあの子を描いて。", "사진이나 글로 마음속의 그 아이를 그려 주세요."),
 '上传最多 3 张参考图，写一句「蓝色短发、白色翅膀」，或者拍一张自拍。左边是你给的参考，右边是还没有形状的 TA。':
   ("Upload up to 3 reference images, write a line like “short blue hair, white wings”, or take a selfie. On the left is your reference; on the right, the character who has no shape yet.",
    "参考画像を最大 3 枚、または「青いショート、白い翼」のような一文、自撮りでも大丈夫。左があなたの参考、右がまだ形のないあの子です。",
    "참고 이미지를 최대 3장 올리거나, ‘파란 단발, 하얀 날개’처럼 한 줄을 쓰거나, 셀카를 찍어도 됩니다. 왼쪽은 당신의 참고, 오른쪽은 아직 형태가 없는 그 아이입니다."),
 '角色图像确认': ("Confirm the images", "キャラ画像の確認", "캐릭터 이미지 확인"),
 '看看，这是不是你想象的 TA。': ("Is this who you had in mind?", "思い描いた姿になっていますか？", "상상했던 모습인가요?"),
 'Galatea 先画出立绘和三视图，正面、侧面、背面都看得到。哪里不像就直接说，比如「头发再短一点」，改到你满意为止。':
   ("Galatea first draws a character sheet with front, side and back views. If something is off, just say so — “shorter hair, please” — and it revises until you are happy.",
    "Galatea はまず立ち絵と三面図（正面・側面・背面）を描きます。違うところは「髪をもう少し短く」のようにそのまま伝えれば、納得いくまで直します。",
    "Galatea가 먼저 정면·측면·후면이 보이는 캐릭터 시트를 그립니다. 다른 부분은 ‘머리를 조금 더 짧게’처럼 그대로 말하면, 마음에 들 때까지 고칩니다."),
 '试试动作': ("Try a little motion", "動きを試す", "움직여 보기"),
 'TA 从光里走出来，和 TA 打个招呼吧。': ("They step out of the light. Say hello.", "光の中からあの子が出てきます。あいさつしてみよう。", "빛 속에서 그 아이가 걸어 나옵니다. 인사해 보세요."),
 '你确认后，Galatea 开始建模、绑定骨骼、做表情。这一步要一点时间，可以先离开，进度会保存。做好的 TA 会眨眼、说话、挥手。':
   ("Once you confirm, Galatea builds the model, rigs the skeleton and makes the expressions. This takes a while; you can leave and your progress is saved. The finished character blinks, talks and waves.",
    "確認すると、Galatea がモデル作成・ボーン設定・表情づくりを始めます。少し時間がかかるので、いったん離れても大丈夫。進捗は保存されます。完成したあの子は、まばたきして、話して、手を振ります。",
    "확인하면 Galatea가 모델링, 뼈대 설정, 표정 작업을 시작합니다. 시간이 조금 걸리니 잠시 떠나도 됩니다. 진행 상황은 저장됩니다. 완성된 그 아이는 눈을 깜빡이고, 말하고, 손을 흔듭니다."),
 '开始使用': ("Start using", "使いはじめる", "사용 시작"),
 '给 TA 一个名字，开始新的故事。': ("Give them a name and start your story.", "名前をつけて、新しい物語をはじめよう。", "이름을 지어 주고 새 이야기를 시작하세요."),
 '配上声音，直接带进 Echuu 的直播间开播；也可以下载 VRM 文件，带去别处。':
   ("Add a voice and go live in an Echuu stream room, or download the VRM file and take them anywhere.",
    "声をつけて Echuu の配信ルームでそのまま配信。VRM ファイルをダウンロードして、ほかの場所で使うこともできます。",
    "목소리를 입혀 Echuu 방송실에서 바로 방송하거나, VRM 파일을 내려받아 다른 곳에서 쓸 수 있습니다."),
 '1 参考': ("1 Reference", "1 参考", "1 참고"),
 '2 确认': ("2 Confirm", "2 確認", "2 확인"),
 '3 动作': ("3 Motion", "3 動き", "3 움직임"),
 '4 使用': ("4 Use", "4 使う", "4 사용"),
 '向下滚动': ("Scroll", "スクロール", "스크롤"),
 '介绍': ("Introduction", "はじめに", "소개"),
 '四步': ("Four steps", "4 つのステップ", "네 단계"),
 '星碎': ("Star Shards", "星のかけら", "별 조각"),
 '怎么开始': ("Getting started", "はじめ方", "시작하기"),
 '今天我们推出 Galatea。给它一张图、一句话，或者一张自拍，它会先画出 TA 的设定图。你确认之后，它再把 TA 做成一个会眨眼、说话、挥手的 3D 角色，直接带进 Echuu 的直播间。':
   ("Today we are launching Galatea. Give it a picture, a sentence or a selfie, and it first draws a character sheet. Once you approve it, Galatea turns that sheet into a 3D character that blinks, talks and waves, ready to go live in Echuu.",
    "本日、Galatea を公開します。画像、ひとこと、または自撮りを渡すと、まずキャラクターの設定画を描きます。あなたが確認したら、まばたきして話して手を振る 3D キャラクターに仕上げ、そのまま Echuu の配信ルームへ連れていけます。",
    "오늘 Galatea를 공개합니다. 이미지, 한 문장, 또는 셀카를 주면 먼저 캐릭터 설정화를 그립니다. 확인하면 눈을 깜빡이고 말하고 손을 흔드는 3D 캐릭터로 만들어, 바로 Echuu 방송실로 데려갈 수 있습니다."),
 '这个名字来自一个古希腊神话。雕刻家皮格马利翁用象牙刻了一位少女，刻得太好，他爱上了她。爱神被打动，让雕像有了体温。后来的人叫她 Galatea。':
   ("The name comes from a Greek myth. The sculptor Pygmalion carved a young woman out of ivory and carved her so well that he fell in love with her. Moved, the goddess of love gave the statue warmth and life. Later tellers called her Galatea.",
    "名前はギリシャ神話から。彫刻家ピュグマリオンは象牙で少女を彫り、その出来のよさに恋をしました。心を動かされた愛の女神が像にぬくもりを与え、のちに人々は彼女を Galatea と呼びました。",
    "이름은 그리스 신화에서 왔습니다. 조각가 피그말리온은 상아로 소녀를 조각했고, 너무 잘 만든 나머지 그녀를 사랑하게 되었습니다. 감동한 사랑의 여신이 조각상에 온기를 주었고, 훗날 사람들은 그녀를 Galatea라고 불렀습니다."),
 '很多人心里也有这样一个角色：草稿本上画过几次的人，故事里写过的名字，一张拍得不太清楚的自拍。TA 一直在那里，只是还没有形状。Galatea 做的事，就是把 TA 刻出来，再让 TA 睁开眼睛。':
   ("Many of us carry a character like that: someone sketched a few times in a notebook, a name from a story, a blurry selfie. They have always been there, just without a shape. Galatea carves them out, then lets them open their eyes.",
    "多くの人の心にも、そんなキャラクターがいます。ノートに何度か描いた人、物語に書いた名前、少しぼやけた自撮り。ずっとそこにいるのに、まだ形がない。Galatea はその子を彫り出し、目をひらかせます。",
    "많은 사람의 마음속에도 그런 캐릭터가 있습니다. 노트에 몇 번 그려 본 사람, 이야기 속에 써 둔 이름, 조금 흐릿한 셀카. 늘 거기 있었지만 아직 형태가 없을 뿐입니다. Galatea는 그 아이를 깎아 내고, 눈을 뜨게 합니다."),
 '一张图就够。': ("One picture is enough.", "画像は 1 枚で十分。", "이미지 한 장이면 충분합니다."),
 '最多上传 3 张参考图，正面全身最好。也可以只写一句话，比如「蓝色短发，白色翅膀」。没有想法的话，点「帮我想一个」，从画风、性格和氛围里挑一个起点。':
   ("Upload up to 3 reference images; a full-body front view works best. Or write a single line, such as “short blue hair, white wings”. No ideas yet? Tap “Help me imagine” and pick a starting point from styles, personalities and moods.",
    "参考画像は最大 3 枚、全身の正面がおすすめです。「青いショート、白い翼」のような一文だけでも大丈夫。思いつかないときは「一緒に考える」を押して、画風・性格・雰囲気から出発点を選べます。",
    "참고 이미지는 최대 3장, 정면 전신이 가장 좋습니다. ‘파란 단발, 하얀 날개’처럼 한 문장만 써도 됩니다. 떠오르지 않으면 ‘함께 상상하기’를 눌러 화풍·성격·분위기에서 출발점을 고르세요."),
 '先看图，再建模。': ("See the picture before the model.", "モデルの前に、まず絵を。", "모델보다 그림을 먼저."),
 'Galatea 会先画出立绘和三视图。哪里不像，就直接告诉它，比如「头发再短一点」，改到你满意为止。只有你确认了，它才开始做模型。':
   ("Galatea first draws a full illustration and a three-view sheet. If something is off, tell it directly — “shorter hair, please” — and it revises until you are happy. It only starts the model after you confirm.",
    "Galatea はまず立ち絵と三面図を描きます。違うところは「髪をもう少し短く」のように直接伝えれば、納得いくまで直します。モデルづくりは、あなたが確認してから始まります。",
    "Galatea는 먼저 전신 일러스트와 삼면도를 그립니다. 다른 부분은 ‘머리를 조금 더 짧게’처럼 바로 말하면 마음에 들 때까지 고칩니다. 모델 작업은 당신이 확인한 뒤에야 시작됩니다."),
 'TA 会动。': ("They move.", "あの子は動きます。", "그 아이는 움직입니다."),
 '做好的角色会眨眼、说话、转头、挥手，也会唱歌。可以拖着 TA 转一圈看背面。':
   ("A finished character blinks, talks, turns their head, waves and sings. Drag to spin them around and see the back.",
    "完成したキャラクターは、まばたき、おしゃべり、振り向き、手を振ることができ、歌も歌います。ドラッグで回して背中も見られます。",
    "완성된 캐릭터는 눈을 깜빡이고, 말하고, 고개를 돌리고, 손을 흔들고, 노래도 합니다. 드래그해서 한 바퀴 돌려 뒷모습도 볼 수 있습니다."),
 'TA 属于你。': ("They are yours.", "あの子はあなたのもの。", "그 아이는 당신의 것입니다."),
 '角色保存在你的账户里。你可以给 TA 起名字、配上声音直接开播，也可以下载 VRM 文件，带到别的软件里用。':
   ("Characters are saved to your account. Name them and add a voice to go live, or download the VRM file and use it in other software.",
    "キャラクターはあなたのアカウントに保存されます。名前と声をつけてそのまま配信することも、VRM ファイルをダウンロードしてほかのソフトで使うこともできます。",
    "캐릭터는 당신의 계정에 저장됩니다. 이름과 목소리를 붙여 바로 방송하거나, VRM 파일을 내려받아 다른 소프트웨어에서 쓸 수 있습니다."),
 '和开场里看到的一样，一共四步。第 3 步要等一会儿，你可以先离开页面，进度会自动保存。':
   ("There are four steps, the same ones you saw at the top. Step 3 takes a while; you can leave the page and your progress is saved automatically.",
    "冒頭で見たとおり、ステップは 4 つです。ステップ 3 は少し時間がかかるので、ページを離れても大丈夫。進捗は自動で保存されます。",
    "처음에 본 것처럼 모두 네 단계입니다. 3단계는 시간이 조금 걸리니 페이지를 떠나도 됩니다. 진행 상황은 자동으로 저장됩니다."),
 '步骤': ("Step", "ステップ", "단계"),
 '你做什么': ("What you do", "あなたがすること", "당신이 하는 일"),
 'Galatea 做什么': ("What Galatea does", "Galatea がすること", "Galatea가 하는 일"),
 '上传图片、写一句描述，或者拍一张自拍': ("Upload images, write a description, or take\u00a0a\u00a0selfie", "画像をアップロード、ひとこと説明、または自撮り", "이미지를 올리거나, 설명을 쓰거나, 셀카를 찍기"),
 '理解你想要的样子': ("Works out what you have in mind", "あなたの思い描く姿を読み取る", "당신이 원하는 모습을 파악"),
 '看立绘和三视图，满意就确认，不满意就说哪里要改': ("Review the illustration and three views; confirm, or say what\u00a0to\u00a0change", "立ち絵と三面図を見て、よければ確認、違えば直したいところを伝える", "일러스트와 삼면도를 보고, 좋으면 확인하고 아니면 고칠 곳을 말하기"),
 '画图，按你的话修改': ("Draws, and revises from your words", "絵を描き、あなたの言葉どおりに直す", "그림을 그리고, 당신의 말대로 수정"),
 '等 TA 做好，然后打个招呼': ("Wait for them, then say hello", "完成を待って、あいさつ", "완성을 기다린 뒤 인사하기"),
 '建模、绑定骨骼、做表情和动作': ("Builds the model, rigs it, makes expressions\u00a0and\u00a0motion", "モデル作成、ボーン設定、表情と動き", "모델링, 뼈대 설정, 표정과 동작"),
 '起名字、配声音': ("Name them, add a voice", "名前と声をつける", "이름과 목소리 붙이기"),
 '带进直播间，或者导出 VRM': ("Takes them live, or exports a VRM", "配信ルームへ、または VRM を書き出し", "방송실로 데려가거나 VRM으로 내보내기"),
 '自拍只在你点「生成立绘」时才会发送到生成服务，在那之前只留在你自己的页面上。请使用你有权使用的参考图。':
   ("A selfie is sent to the generation service only when you tap “Create concept”; until then it stays on your page. Please use reference images you have the right to use.",
    "自撮りは「設定画を生成」を押したときだけ生成サービスに送られ、それまではあなたのページにだけ残ります。使用権のある参考画像をご利用ください。",
    "셀카는 ‘설정화 생성’을 누를 때만 생성 서비스로 전송되며, 그 전에는 당신의 페이지에만 남습니다. 사용 권한이 있는 참고 이미지를 사용해 주세요."),
 '花冠和长裙': ("Flower crown and gown", "花冠とロングドレス", "꽃관과 긴 드레스"),
 '猫耳学生': ("Cat-eared student", "猫耳の学生", "고양이 귀 학생"),
 '卫衣少年': ("Boy in a hoodie", "パーカーの少年", "후드티 소년"),
 '星袍法师': ("Wizard in a star robe", "星のローブの魔法使い", "별 로브 마법사"),
 '美式卡通': ("Western cartoon", "アメリカンカートゥーン", "미국 카툰"),
 '内测里的真实结果。每张卡片左上角是确认过的设定图，大图是 Galatea 做出来的 3D 角色，摆着待机动作。从二次元、长袍法师到美式卡通，画风都能接。':
   ("Real results from the beta. The small image on each card is the approved character sheet; the large one is the 3D character Galatea built, in an idle pose. Anime, robed wizards, Western cartoons — it handles each style.",
    "ベータ版での実際の結果です。各カードの左上が確認済みの設定画、大きな画像が Galatea の作った 3D キャラクター（待機ポーズ）。アニメ調からローブの魔法使い、アメリカンカートゥーンまで対応します。",
    "베타에서 나온 실제 결과입니다. 각 카드 왼쪽 위는 확인을 마친 설정화, 큰 이미지는 Galatea가 만든 3D 캐릭터(대기 자세)입니다. 애니메이션풍부터 로브 마법사, 미국 카툰까지 소화합니다."),
 '官宣图里是同一个角色的两面：左边是 TA 被画出来以后的样子，右边是还没有形状时的那道光。':
   ("The launch image shows two sides of one character: on the left, how they look once drawn; on the right, the light they were before they had a shape.",
    "告知画像は、ひとりのキャラクターの二つの面。左は描かれたあとの姿、右はまだ形のなかったころの光です。",
    "공개 이미지는 한 캐릭터의 두 얼굴입니다. 왼쪽은 그려진 뒤의 모습, 오른쪽은 아직 형태가 없던 때의 빛입니다."),
 '开场里两只手之间的那颗星，叫星碎。这个名字，和 Galatea 整套视觉的气质，都来自 yeule 的《电子脉络》：':
   ("The star between the two hands at the top is called a Star Shard. Both the name and the look of Galatea come from 《电子脉络》 by yeule. We quote it here in the Chinese we work from:",
    "冒頭で二つの手のあいだにある星は「星のかけら」。この名前も Galatea のビジュアルの空気も、yeule の《电子脉络》から来ています。私たちが手元に置いている中国語訳のまま引用します。",
    "처음에 두 손 사이에 있던 별을 ‘별 조각’이라고 부릅니다. 이 이름과 Galatea 전체의 분위기는 yeule의 《电子脉络》에서 왔습니다. 우리가 곁에 두는 중국어 번역 그대로 인용합니다."),
 '我们喜欢这里面的意思：你和你心里的 TA，本来就是同一种东西。所以 Galatea 里的光是蓝色的、碎的、有一点过曝，像一颗星裂开时的样子。':
   ("The lines say that when you cry, everyone cries with you, as if we were all dust cut from the same star shard. We like what that means: you and the character in your heart are made of the same thing. So the light in Galatea is blue, broken and a little overexposed, like a star at the moment it cracks.",
    "あなたが泣くとき、みんなも一緒に泣く。まるで同じ星のかけらから切り出された塵のように、という一節です。あなたと心の中のあの子は、もともと同じものでできている。だから Galatea の光は青く、砕けていて、少し露出オーバー。星が割れる瞬間のように。",
    "당신이 울 때 모두가 함께 운다, 마치 같은 별 조각에서 잘려 나온 먼지인 것처럼, 이라는 구절입니다. 당신과 마음속의 그 아이는 원래 같은 것으로 이루어져 있다는 뜻이 좋았습니다. 그래서 Galatea의 빛은 파랗고, 부서져 있고, 조금 과노출되어 있습니다. 별이 갈라지는 순간처럼."),
 '星碎也是 Galatea 里用来生成角色的点数。开始生成时，系统先冻结所需的星碎；角色交付成功才扣除，没有成功就全部退回。':
   ("Star Shards are also what you spend in Galatea to create a character. When a run starts, the shards it needs are held; they are only charged once the character is delivered, and returned in full if it is not.",
    "星のかけらは、Galatea でキャラクターを作るときに使うポイントでもあります。生成を始めると必要な分を一時的に確保し、キャラクターの納品が成功したときにだけ差し引きます。失敗した場合は全額戻ります。",
    "별 조각은 Galatea에서 캐릭터를 만들 때 쓰는 포인트이기도 합니다. 생성을 시작하면 필요한 만큼 먼저 묶어 두고, 캐릭터가 성공적으로 전달되었을 때만 차감합니다. 실패하면 전액 돌려드립니다."),
 '生成一个角色需要的星碎': ("Star Shards to create one character", "キャラクター 1 体の生成に必要な星のかけら", "캐릭터 하나 생성에 필요한 별 조각"),
 '内测前 300 位激活用户获赠的星碎': ("Star Shards given to each of the first 300 beta users who activate", "ベータ版で最初に有効化した 300 人に贈る星のかけら", "베타에서 먼저 활성화한 300명에게 드리는 별 조각"),
 'Galatea 正在 Echuu 内测中，分批开放。登录 Echuu，在首页选「Create Streamer」进入。你也可以用邀请链接把朋友带进来。':
   ("Galatea is in beta inside Echuu and opening in waves. Sign in to Echuu and choose “Create Streamer” on the home screen. You can also bring friends in with an invite link.",
    "Galatea は Echuu のベータ版として順次公開中です。Echuu にログインし、ホームで「Create Streamer」を選んでください。招待リンクで友だちを誘うこともできます。",
    "Galatea는 Echuu 베타에서 순차적으로 열리고 있습니다. Echuu에 로그인한 뒤 홈에서 ‘Create Streamer’를 선택하세요. 초대 링크로 친구를 데려올 수도 있습니다."),
 '打开 Galatea': ("Open Galatea", "Galatea をひらく", "Galatea 열기"),
 'Galatea · 内测': ("Galatea · Beta", "Galatea · ベータ", "Galatea · 베타"),
 '两张贴在一起的脸：左边是本色的角色，右边是发着光的同一个角色，两人都看着镜头，中间是一颗星':
   ("Two faces pressed together: on the left the character in her own colours, on the right the same character glowing; both look at the camera, with a star between them",
    "寄り添う二つの顔。左は本来の色のキャラクター、右は光をまとった同じキャラクター。二人ともこちらを見つめ、あいだに星がひとつ",
    "맞닿은 두 얼굴. 왼쪽은 본래 색의 캐릭터, 오른쪽은 빛나는 같은 캐릭터. 둘 다 카메라를 보고 있고, 사이에 별이 하나 있다"),
 '第 1 步': ("Step 1", "ステップ 1", "1단계"),
 '第 2 步': ("Step 2", "ステップ 2", "2단계"),
 '第 3 步': ("Step 3", "ステップ 3", "3단계"),
 '第 4 步': ("Step 4", "ステップ 4", "4단계"),
 '目录': ("Contents", "目次", "목차"),
 '穿水手服的少女侧脸对着一尊裂开的石膏胸像，两人之间的远处站着发光的她，仰着头张开手臂，像刚刚醒来':
   ("A girl in a sailor uniform faces a cracked plaster bust in profile; far off between them, a glowing version of her stands with her head thrown back and arms open, as if just waking",
    "セーラー服の少女が、ひびの入った石膏の胸像と横顔で向き合う。そのあいだの奥に、光をまとった彼女が顔を上げ、腕をひらいて、目覚めたばかりのように立っている",
    "세일러복 소녀가 금이 간 석고 흉상과 옆얼굴로 마주 선다. 둘 사이 저 멀리, 빛나는 그녀가 고개를 젖히고 팔을 벌린 채 막 깨어난 듯 서 있다"),
 '两尊残缺的石膏像虚在镜头前，她从中间的缝隙里侧身回头，一道光落在她的眼睛上':
   ("Two broken plaster busts blur in front of the lens; through the gap between them she turns and looks back, a band of light across her eye",
    "レンズの前でぼやける、欠けた二体の石膏像。そのすき間から彼女が振り返り、ひと筋の光が目にかかる",
    "렌즈 앞에 흐릿한 부서진 석고상 두 개. 그 틈 사이로 그녀가 몸을 돌려 돌아보고, 한 줄기 빛이 눈 위에 걸린다"),
 'Galatea 官宣图：两张脸贴在一起，左边是本色的角色，右边发着光':
   ("Galatea launch image: two faces pressed together, the character in her own colours on the left and glowing on the right",
    "Galatea 告知画像：寄り添う二つの顔。左は本来の色、右は光をまとっている",
    "Galatea 공개 이미지: 맞닿은 두 얼굴, 왼쪽은 본래 색, 오른쪽은 빛난다"),
 '她站在一面墙前，墙上投着一尊胸像巨大的影子，影子的侧脸和她相对':
   ("She stands before a wall that carries the huge shadow of a bust, its profile facing hers",
    "壁の前に立つ彼女。壁には胸像の大きな影が落ち、その横顔が彼女と向き合う",
    "벽 앞에 선 그녀. 벽에는 흉상의 거대한 그림자가 드리워 있고, 그 옆얼굴이 그녀와 마주한다"),
}
# 卡片 alt：「名字：做好的 3D 角色 / 确认过的设定图」
for zh in ['花冠和长裙', '猫耳学生', '卫衣少年', '星袍法师', '美式卡通']:
    en, ja, ko = T[zh]
    T[f'{zh}：做好的 3D 角色'] = (f'{en}: the finished 3D character', f'{ja}：完成した 3D キャラクター', f'{ko}: 완성된 3D 캐릭터')
    T[f'{zh}：确认过的设定图'] = (f'{en}: the approved character sheet', f'{ja}：確認済みの設定画', f'{ko}: 확인을 마친 설정화')

META = {
 'zh': dict(lang='zh-CN', title='Galatea 发布 · Echuu', og='Galatea · 让你心里的 TA，睁开眼睛',
            desc='Galatea：给它一张图、一句话或一张自拍，它先画出 TA 的设定图，你确认后再做成会眨眼、说话、挥手的 3D 角色，直接带进 Echuu 的直播间。', locale='zh_CN', date='2026.11.28 · Echuu'),
 'en': dict(lang='en', title='Introducing Galatea · Echuu', og='Galatea · Let the one in your heart open their eyes',
            desc='Give Galatea a picture, a sentence or a selfie. It draws a character sheet first, then turns it into a 3D character that blinks, talks and waves, ready to go live in Echuu.', locale='en_US', date='2026.11.28 · Echuu'),
 'ja': dict(lang='ja', title='Galatea 公開 · Echuu', og='Galatea · 心の中のあの子に、目をひらかせよう',
            desc='画像、ひとこと、または自撮りから、Galatea がまず設定画を描き、確認後にまばたきして話して手を振る 3D キャラクターに仕上げます。そのまま Echuu で配信できます。', locale='ja_JP', date='2026.11.28 · Echuu'),
 'ko': dict(lang='ko', title='Galatea 공개 · Echuu', og='Galatea · 마음속의 그 아이가 눈을 뜨도록',
            desc='이미지, 한 문장, 또는 셀카를 주면 Galatea가 먼저 설정화를 그리고, 확인 후 눈을 깜빡이고 말하고 손을 흔드는 3D 캐릭터로 만들어 Echuu에서 바로 방송할 수 있습니다.', locale='ko_KR', date='2026.11.28 · Echuu'),
}

T['作者：Shadow（Galatea 算法工程师）、Cory（设计概念与 UX）'] = (
    'By Shadow (Galatea algorithm engineer) and Cory (design concept and UX)',
    '執筆：Shadow（Galatea アルゴリズムエンジニア）、Cory（デザインコンセプト・UX）',
    '글: Shadow(Galatea 알고리즘 엔지니어), Cory(디자인 콘셉트·UX)')

# 2026-11-29 第二版：跳到正文、加载、会动的 TA、常见问题
T.update({
 '正在加载': ("Loading", "読み込み中", "불러오는 중"),
 '深棕长发、水手服、白色过膝袜': ("Long dark-brown hair, sailor uniform, white knee socks", "こげ茶のロングヘア、セーラー服、白いニーハイ", "짙은 갈색 긴 머리, 세일러복, 흰 니삭스"),
 '点一下中间的星星': ("Tap the star", "まんなかの星をタップ", "가운데 별을 눌러 보세요"),
 '跳到正文 ↓': ("Skip to article ↓", "本文へ ↓", "본문으로 ↓"),
 '会动的 TA': ("See them move", "動くあの子", "움직이는 그 아이"),
 '常见问题': ("Questions", "よくある質問", "자주 묻는 질문"),
 '和开场里看到的一样，一共四步。只有第 3 步需要等，你可以先离开页面，进度会自动保存。':
   ("There are four steps, the same ones you saw at the top. Only step 3 takes a while; you can leave the page and your progress is saved automatically.",
    "冒頭で見たとおり、ステップは 4 つ。待ち時間があるのはステップ 3 だけで、ページを離れても進捗は自動で保存されます。",
    "처음에 본 것처럼 모두 네 단계입니다. 기다려야 하는 건 3단계뿐이고, 페이지를 떠나도 진행 상황은 자동으로 저장됩니다."),
 '下面是内测里做出来的真实角色。每个都按「你给的参考 → 确认的设定图 → 3D 角色」排开，3D 角色可以拖动转身，也可以换几个动作看看。':
   ("These are real characters made during the beta, each laid out as your reference → the approved sheet → the 3D character. Drag the character to turn them, and try a few motions.",
    "ベータ版で実際に作られたキャラクターです。それぞれ「あなたの参考 → 確認した設定画 → 3D キャラクター」の順に並べました。3D はドラッグで回せて、動きも切り替えられます。",
    "베타에서 실제로 만들어진 캐릭터들입니다. 각각 ‘당신의 참고 → 확인한 설정화 → 3D 캐릭터’ 순서로 놓았습니다. 3D 캐릭터는 드래그해서 돌릴 수 있고, 동작도 바꿔 볼 수 있습니다."),
 '你给的参考': ("Your reference", "あなたの参考", "당신의 참고"),
 '确认的设定图': ("Approved sheet", "確認した設定画", "확인한 설정화"),
 '正在下载 3D 模型': ("Downloading the 3D model", "3D モデルを読み込み中", "3D 모델 내려받는 중"),
 '拖动可以转身': ("Drag to turn", "ドラッグで回転", "드래그해서 돌리기"),
 '模型没有加载出来，换一个试试': ("The model didn’t load. Try another.", "読み込めませんでした。別のキャラを試してください", "모델을 불러오지 못했습니다. 다른 캐릭터를 눌러 보세요"),
 '待机': ("Idle", "待機", "대기"),
 '挥手': ("Wave", "手を振る", "손 흔들기"),
 '说话': ("Talk", "話す", "말하기"),
 '唱歌': ("Sing", "歌う", "노래"),
 '跳舞': ("Dance", "踊る", "춤"),
 '模型都由 Galatea 在内测中生成，动作来自 Echuu 的动作库。每个模型约 12 MB，滚到这里才开始下载。':
   ("All models were generated by Galatea during the beta; the motions come from Echuu’s motion library. Each model is about 12 MB and only downloads when you scroll here.",
    "モデルはすべてベータ版の Galatea が生成したもので、動きは Echuu のモーションライブラリから。各モデルは約 12 MB で、ここまでスクロールしたときだけ読み込みます。",
    "모델은 모두 베타에서 Galatea가 생성했고, 동작은 Echuu 동작 라이브러리에서 가져왔습니다. 모델마다 약 12MB이며, 여기까지 스크롤했을 때만 내려받습니다."),
 '要等多久？': ("How long does it take?", "どのくらい待つ？", "얼마나 걸리나요?"),
 '画设定图比较快。你确认之后的建模、绑定骨骼和做表情要更久，通常是几十分钟。页面上会显示预计剩余时间，你可以先离开，好了再回来。':
   ("The character sheet is quick. Modelling, rigging and expressions after you confirm take longer, usually tens of minutes. The page shows an estimate of the time left, and you can leave and come back.",
    "設定画は比較的すぐ。確認後のモデル作成・ボーン設定・表情づくりには時間がかかり、ふつうは数十分です。残り時間の目安が表示されるので、いったん離れて戻ってきても大丈夫。",
    "설정화는 비교적 빠릅니다. 확인 후 모델링, 뼈대 설정, 표정 작업은 더 오래 걸려 보통 수십 분입니다. 남은 시간 예상이 표시되니 잠시 떠났다가 돌아와도 됩니다."),
 '要花多少？': ("What does it cost?", "費用は？", "비용은 얼마인가요?"),
 '生成一个角色需要 3,500 星碎。开始生成时先冻结这些星碎，角色交付成功才扣除；没有成功，全部退回。星碎可以在 Galatea 里充值。内测前 300 位激活的用户，每人获赠 3,800 星碎。':
   ("One character costs 3,500 Star Shards. They are held when generation starts and only charged once the character is delivered; if it fails, they all come back. You can top up shards in Galatea. The first 300 beta users who activate each get 3,800 Star Shards.",
    "キャラクター 1 体の生成には 3,500 星のかけらが必要です。生成開始時に確保し、納品に成功したときだけ差し引きます。失敗した場合は全額戻ります。星のかけらは Galatea でチャージできます。ベータ版で最初に有効化した 300 人には、3,800 星のかけらを贈ります。",
    "캐릭터 하나에 별 조각 3,500개가 필요합니다. 생성을 시작할 때 묶어 두고, 캐릭터가 성공적으로 전달되었을 때만 차감합니다. 실패하면 전액 돌려드립니다. 별 조각은 Galatea에서 충전할 수 있습니다. 베타에서 먼저 활성화한 300명에게는 별 조각 3,800개를 드립니다."),
 '参考图有什么要求？': ("What can I upload?", "参考画像の条件は？", "참고 이미지 조건은?"),
 'PNG 或 JPG，每张不超过 10 MB，最多 3 张，正面全身效果最好。也可以只写一句描述，或者拍一张自拍。请使用你有权使用的图片。':
   ("PNG or JPG, up to 10 MB each, at most 3 images; a full-body front view works best. You can also just write a description or take a selfie. Please use images you have the right to use.",
    "PNG または JPG、1 枚 10 MB まで、最大 3 枚。全身の正面がいちばんきれいに仕上がります。説明文だけ、自撮りだけでも大丈夫。使用権のある画像をご利用ください。",
    "PNG 또는 JPG, 장당 10MB 이하, 최대 3장이며 정면 전신이 가장 좋습니다. 설명 한 줄이나 셀카만으로도 됩니다. 사용 권한이 있는 이미지를 사용해 주세요."),
 '自拍会被上传吗？': ("Is my selfie uploaded?", "自撮りはアップロードされる？", "셀카가 업로드되나요?"),
 '只有在你点「生成立绘」时才会发送到生成服务。在那之前，照片只留在你自己的页面上。':
   ("Only when you tap “Create concept” is it sent to the generation service. Until then, the photo stays on your own page.",
    "「設定画を生成」を押したときだけ生成サービスに送られます。それまでは、写真はあなたのページにだけ残ります。",
    "‘설정화 생성’을 누를 때만 생성 서비스로 전송됩니다. 그 전까지 사진은 당신의 페이지에만 남습니다."),
 '不满意能改吗？': ("Can I change it?", "気に入らなければ直せる？", "마음에 안 들면 고칠 수 있나요?"),
 '设定图可以一直改，直到你确认。确认之后才开始建模。':
   ("You can keep revising the character sheet until you confirm it. Modelling only starts after that.",
    "設定画は、確認するまで何度でも直せます。モデルづくりは確認のあとに始まります。",
    "설정화는 확인할 때까지 계속 고칠 수 있습니다. 모델링은 그 뒤에 시작됩니다."),
 '做好的角色能拿去别处用吗？': ("Can I use my character elsewhere?", "完成したキャラはほかでも使える？", "완성된 캐릭터를 다른 곳에서도 쓸 수 있나요?"),
 '角色保存在你的账户里。你可以在 Echuu 里直接开播，也可以下载 VRM 文件，在支持 VRM 的软件里使用。':
   ("Characters are saved to your account. You can go live with them in Echuu, or download the VRM file and use it in any software that supports VRM.",
    "キャラクターはあなたのアカウントに保存されます。Echuu でそのまま配信することも、VRM ファイルをダウンロードして VRM 対応のソフトで使うこともできます。",
    "캐릭터는 당신의 계정에 저장됩니다. Echuu에서 바로 방송하거나, VRM 파일을 내려받아 VRM을 지원하는 소프트웨어에서 쓸 수 있습니다."),
 'Galatea 正在 Echuu 内测中，分批开放。登录 Echuu，在首页选「创建主播」进入。你也可以用邀请链接把朋友带进来。':
   ("Galatea is in beta inside Echuu and opening in waves. Sign in to Echuu and choose “Create Streamer” on the home screen. You can also bring friends in with an invite link.",
    "Galatea は Echuu のベータ版として順次公開中です。Echuu にログインし、ホームで「配信者を作成」を選んでください。招待リンクで友だちを誘うこともできます。",
    "Galatea는 Echuu 베타에서 순차적으로 열리고 있습니다. Echuu에 로그인한 뒤 홈에서 ‘스트리머 만들기’를 선택하세요. 초대 링크로 친구를 데려올 수도 있습니다."),
 '选择角色': ("Choose a character", "キャラクターを選ぶ", "캐릭터 선택"),
 '可以拖动旋转的 3D 角色': ("A 3D character you can drag to turn", "ドラッグで回せる 3D キャラクター", "드래그해서 돌릴 수 있는 3D 캐릭터"),
 '动作': ("Motions", "動き", "동작"),
})

# 2026-11-29 日文 / 韩文润色：步骤名和引导语与产品里（galatea/copy.ts）一致，生硬的句子重写
T.update({
 '他回到家中，走向他的少女雕像，伏在床榻上吻了她：她似乎有了暖意；他再次凑上双唇，也用双手试探着轻触她的胸膛。触碰之下，象牙渐渐软化，褪去坚硬，在指尖下微陷并顺从退让，宛如许墨托斯山的蜂蜡在阳光下软化，经拇指揉捏便弯折成种种形态，正是在摩挲中变得柔顺可用。':
   ("When he came home, he went to the statue of his girl, leaned over the couch and kissed her: she seemed to grow warm. He brought his lips to hers again and touched her breast with his hands. The ivory softened under his touch, lost its hardness, gave and yielded to his fingers, the way wax from Mount Hymettus softens in the sun and, worked by the thumb, bends into many shapes and becomes pliant through the handling itself.",
    "家に帰ると、彼は少女の像のもとへ行き、寝台に身をかがめて口づけた。像はぬくもりを帯びたように思えた。もう一度唇を寄せ、両手でそっと胸に触れてみる。触れるうちに象牙はやわらぎ、硬さを失って、指の下でくぼみ、従うように退いた。ヒュメットス山の蜜蝋が日の光にやわらぎ、親指でこねられていくつもの形に曲がり、触れられることでかえってしなやかになるように。",
    "집에 돌아오자 그는 소녀상에게 가서 침상에 몸을 기울여 입을 맞추었다. 그녀가 따뜻해진 것 같았다. 다시 입술을 가져가고, 두 손으로 가슴을 가만히 더듬어 보았다. 손이 닿자 상아는 부드러워지고 단단함을 잃은 채 손가락 아래로 들어가며 순순히 물러났다. 히메토스산의 밀랍이 햇볕에 녹아 엄지로 주무르는 대로 여러 모양으로 휘고, 만질수록 오히려 부드러워지는 것처럼."),
 '他惊呆了，半信半疑地欣喜，又生怕是一场幻觉，于是这位爱人一次又一次用手抚摸着他祈求来的心愿。那是血肉之躯！拇指探触之下，脉搏正在跃动。此时，这位帕福斯英雄满怀深情地吐露最丰沛的言辞，向维纳斯致谢，并终于用自己的双唇紧贴上不再虚假的双唇；少女感受到了这番吻，羞红了脸，怯生生地将目光抬向光明，在望见苍穹的同时，也望见了她的爱人。':
   ("He stood amazed, glad and unsure, afraid he was being fooled, and again and again the lover touched with his hand what he had prayed for. It was a body! Under his thumb the veins were beating. Then the hero of Paphos poured out his fullest words of thanks to Venus, and at last pressed his lips to lips that were no longer false. The girl felt the kisses and blushed, and lifting her shy eyes to the light, she saw the sky and her lover at the same moment.",
    "彼は呆然とし、半ば疑いながら喜び、幻ではないかと恐れて、恋する男は何度も何度も、祈って得たものを手で確かめた。それは生きた身体だった。親指の下で脈が打っている。そのときパフォスの英雄は、ありったけの言葉でウェヌスに感謝し、ついに偽りではなくなった唇に自分の唇を重ねた。少女は口づけを感じて頬を染め、おずおずと目を光のほうへ上げて、空と同時に恋人を見た。",
    "그는 넋을 잃은 채 반신반의하며 기뻐했고, 혹시 환상은 아닐까 두려워 몇 번이고 손으로 자신이 빌던 소원을 다시 쓰다듬었다. 살아 있는 몸이었다! 엄지 아래에서 맥이 뛰고 있었다. 그때 파포스의 영웅은 가장 벅찬 말로 베누스에게 감사를 올리고, 마침내 더는 거짓이 아닌 입술에 자기 입술을 포갰다. 소녀는 입맞춤을 느끼고 얼굴을 붉히며, 수줍은 눈을 빛 쪽으로 들어 올려 하늘과 함께 연인을 보았다."),
 '奥维德《变形记》第十卷 280–294 行':
   ("Ovid, Metamorphoses 10.280–294", "オウィディウス『変身物語』第10巻 280–294行", "오비디우스 『변신 이야기』 제10권 280–294행"),
})

T.update({
 '尾巴是自己长出来的，真的。': ('The tail grew on its own. Honestly.', 'しっぽは勝手に生えてきたの。ほんとだよ。', '꼬리는 저절로 자랐어. 진짜야.'),
 '和服先生': ('Man in a kimono', '着物の紳士', '기모노 신사'),
 '眼睛眯着，不代表我没在看你。': ('Narrow eyes don’t mean I’m not watching.', '目を細めてても、ちゃんと見てるよ。', '눈을 가늘게 떠도 다 보고 있어.'),
 '耳机里没在放歌，我只是不想说话。': ('Nothing’s playing in these headphones. I just don’t feel like talking.', 'ヘッドホンからは何も流れてない。話したくないだけ。', '헤드폰에선 아무것도 안 나와. 그냥 말하기 싫을 뿐.'),
 '雨衣小孩': ('Kid in a raincoat', 'レインコートの子', '비옷 입은 아이'),
 '外面下雨了吗？下了我就去踩水。': ('Is it raining? Then I’m going puddle-jumping.', '雨、降ってる？ なら水たまりで遊んでくる。', '비 와? 그럼 물웅덩이 밟으러 갈래.'),
 '游戏少女': ('Gamer girl', 'ゲーマー少女', '게이머 소녀'),
 '手柄挂在腿上，随时准备开一局。': ('The controller’s strapped to my leg. Always ready for a round.', 'コントローラーは脚に。いつでも一戦いけるよ。', '컨트롤러는 다리에 차고 다녀. 언제든 한 판 가능.'),
 '花与长发': ('Flowers and long hair', '花と長い髪', '꽃과 긴 머리'),
 '头上的花每天换一朵，今天是白的。': ('I wear a different flower every day. Today’s is white.', '頭の花は毎日替えるの。今日は白。', '머리 꽃은 매일 바꿔. 오늘은 하얀 꽃.'),
 '黑白洋装': ('Black-and-white frills', '白黒のドレス', '흑백 드레스'),
 '裙子有七层，走路要很小心。': ('Seven layers of skirt. I walk very carefully.', 'スカートは七層。歩くときは慎重に。', '치마가 일곱 겹이라 조심조심 걸어.'),
 '粉发小礼帽': ('Pink hair, tiny top hat', 'ピンク髪と小さなシルクハット', '분홍 머리와 작은 실크햇'),
 '帽子小，是因为想法都装在脑袋里。': ('The hat’s small because all the ideas are in my head.', '帽子が小さいのは、アイデアが全部頭の中にあるから。', '모자가 작은 건 생각이 다 머릿속에 있어서야.'),
 '海盗船长': ('Pirate captain', '海賊船長', '해적 선장'),
 '眼罩是造型，船是真的。': ('The eyepatch is for looks. The ship is real.', '眼帯はおしゃれ。船は本物。', '안대는 멋이고, 배는 진짜야.'),
 '风衣女士': ('Woman in a trench coat', 'トレンチコートの女性', '트렌치코트를 입은 여자'),
 '我比别人写实一点，别在意。': ('I’m a little more realistic than the others. Don’t mind me.', 'みんなより少しリアル寄り。気にしないで。', '다른 애들보다 조금 더 사실적이야. 신경 쓰지 마.'),
 '袍子上的星星，每一颗我都数过。': ('I’ve counted every star on this robe.', 'このローブの星、ひとつ残らず数えたよ。', '이 로브의 별, 하나하나 다 세어 봤지.'),
 '黑大衣': ('Man in a black coat', '黒いコートの男', '검은 코트의 남자'),
 '眼镜是装饰，冷淡是真的。': ('The glasses are for show. The cold shoulder is real.', '眼鏡は飾り。そっけないのは本物。', '안경은 장식이고, 차가운 건 진짜야.'),
 '白发毛衣': ('White hair, big sweater', '白い髪とセーター', '흰 머리와 스웨터'),
 '毛衣大了一号，故意的。': ('The sweater’s a size too big. On purpose.', 'セーターはワンサイズ大きめ。わざとだよ。', '스웨터는 한 치수 크게. 일부러야.'),
 '下面是内测里做出来的十三个角色，画风各不相同。把鼠标放到一个人身上，听 TA 说一句话；点开可以 360 度转着看，旁边是做 TA 时用的那张参考图。':
   ("Thirteen characters made during the beta, each in a different style. Hover over one to hear what they have to say; open one to turn them all the way round, next to the reference image they were made from.",
    "ベータ版で作られた 13 人のキャラクター。画風はみんな違います。マウスを乗せるとひとこと話し、開くと 360 度回して見られます。横にあるのは、その子を作ったときの参考画像です。",
    "베타에서 만들어진 캐릭터 열세 명, 그림체는 모두 다릅니다. 마우스를 올리면 한마디 하고, 열면 360도로 돌려 볼 수 있습니다. 옆에는 그 아이를 만들 때 쓴 참고 이미지가 있습니다."),
 '模型都由 Galatea 在内测中生成，动作来自 Echuu 的动作库。':
   ("All models were generated by Galatea during the beta; the motions come from Echuu’s motion library.",
    "モデルはすべてベータ版の Galatea が生成したもので、動きは Echuu のモーションライブラリから。",
    "모델은 모두 베타에서 Galatea가 생성했고, 동작은 Echuu 동작 라이브러리에서 가져왔습니다."),
 '上一个': ("Previous", "前へ", "이전"),
 '下一个': ("Next", "次へ", "다음"),
 '关闭': ("Close", "閉じる", "닫기"),
})

def _fix(zh, ja=None, ko=None):
    en, j, k = T[zh]; T[zh] = (en, ja or j, ko or k)
_fix('给个参考', '参考を見せて', '참고를 보여주세요')
_fix('用图片或文字，描绘你心中的 TA。', '画像や言葉で、理想の姿を教えて。', '사진이나 글로 상상한 모습을 알려주세요.')
_fix('TA 从光里走出来，和 TA 打个招呼吧。', '光の中からあの子が出てきます。あいさつして、動きを見てみよう。', '빛 속에서 그 아이가 걸어 나와요. 인사하며 움직임을 살펴보세요.')
_fix('给 TA 一个名字，开始新的故事。', '名前をつけて、物語をはじめよう。', '이름을 짓고 이야기를 시작해요.')
_fix('上传最多 3 张参考图，写一句「蓝色短发、白色翅膀」，或者拍一张自拍。左边是你给的参考，右边是还没有形状的 TA。',
     '参考画像を最大 3 枚アップロードするか、「青いショート、白い翼」のように一文で書くか、自撮りでもかまいません。左があなたの参考、右がまだ形のないあの子です。')
_fix('配上声音，直接带进 Echuu 的直播间开播；也可以下载 VRM 文件，带去别处。',
     '声をつければ、Echuu の配信ルームからそのまま配信できます。VRM ファイルをダウンロードして、ほかの場所で使うこともできます。')
_fix('做好的角色会眨眼、说话、转头、挥手，也会唱歌。可以拖着 TA 转一圈看背面。',
     '完成したキャラクターは、まばたきをして、話して、振り向いて、手を振り、歌も歌います。ドラッグで回せば背中も見られます。')
_fix('开场里两只手之间的那颗星，叫星碎。这个名字，和 Galatea 整套视觉的气质，都来自 yeule 的《电子脉络》：',
     '冒頭、二つの手のあいだに浮かんでいた星を「星のかけら」と呼んでいます。この名前も、Galatea のビジュアルの空気も、yeule の《电子脉络》から来ています。ここでは、私たちが大切にしている中国語訳のまま引用します。',
     '처음에 두 손 사이에 떠 있던 별을 ‘별 조각’이라고 부릅니다. 이 이름도, Galatea 전체의 분위기도 yeule의 《电子脉络》에서 왔습니다. 여기서는 우리가 아끼는 중국어 번역 그대로 인용합니다.')
_fix('我们喜欢这里面的意思：你和你心里的 TA，本来就是同一种东西。所以 Galatea 里的光是蓝色的、碎的、有一点过曝，像一颗星裂开时的样子。',
     ko='당신이 울 때 모두가 함께 운다, 마치 같은 별 조각에서 잘려 나온 먼지인 것처럼 — 이런 구절입니다. 당신과 마음속의 그 아이가 원래 같은 것으로 이루어져 있다는 뜻이 좋았습니다. 그래서 Galatea의 빛은 파랗고, 부서져 있고, 조금 과하게 밝습니다. 별이 갈라지는 순간처럼.')
_fix('点一下中间的星星', 'まんなかの星にふれてみて')
_fix('唱歌', ko='노래하기')
_fix('跳舞', ko='춤추기')
_fix('画设定图比较快。你确认之后的建模、绑定骨骼和做表情要更久，通常是几十分钟。页面上会显示预计剩余时间，你可以先离开，好了再回来。',
     '設定画は比較的すぐにできあがります。確認後のモデル作成・ボーン設定・表情づくりには時間がかかり、ふつうは数十分です。残り時間の目安が表示されるので、いったん離れて戻ってきても大丈夫です。')
_fix('生成一个角色需要 3,500 星碎。开始生成时先冻结这些星碎，角色交付成功才扣除；没有成功，全部退回。星碎可以在 Galatea 里充值。内测前 300 位激活的用户，每人获赠 3,800 星碎。',
     'キャラクター 1 体の生成には、星のかけらが 3,500 個必要です。生成を始めるときに確保し、納品に成功したときだけ差し引きます。失敗した場合は全額戻ります。星のかけらは Galatea でチャージできます。ベータ版で最初に有効化した 300 人には、星のかけらを 3,800 個贈ります。')
_fix('PNG 或 JPG，每张不超过 10 MB，最多 3 张，正面全身效果最好。也可以只写一句描述，或者拍一张自拍。请使用你有权使用的图片。',
     'PNG または JPG、1 枚 10 MB まで、最大 3 枚。全身・正面の画像だといちばんきれいに仕上がります。説明文だけ、自撮りだけでも大丈夫です。使用権のある画像をご利用ください。')

# 2026-12-04 文案与排版改版：步骤名、四步表、FAQ 版权条目、奥维德只留 289–294 行
T.update({
 '定下形象': ("Settle the look", "姿を決める", "모습 정하기"),
 '带 TA 出场': ("Take them on stage", "あの子とステージへ", "그 아이와 무대로"),
 '2 形象': ("2 Look", "2 姿", "2 모습"),
 '4 出场': ("4 Stage", "4 ステージ", "4 무대"),
 '那是血肉之躯！拇指探触之下，脉搏正在跃动。此时，这位帕福斯英雄满怀深情地吐露最丰沛的言辞，向维纳斯致谢，并终于用自己的双唇紧贴上不再虚假的双唇；少女感受到了这番吻，羞红了脸，怯生生地将目光抬向光明，在望见苍穹的同时，也望见了她的爱人。':
   ("It was a body! Under his thumb the veins were beating. Then the hero of Paphos poured out his fullest words of thanks to Venus, and at last pressed his lips to lips that were no longer false. The girl felt the kisses and blushed, and lifting her shy eyes to the light, she saw the sky and her lover at the same moment.",
    "それは生きた身体だった。親指の下で脈が打っている。そのときパフォスの英雄は、ありったけの言葉でウェヌスに感謝し、ついに偽りではなくなった唇に自分の唇を重ねた。少女は口づけを感じて頬を染め、おずおずと目を光のほうへ上げて、空と同時に恋人を見た。",
    "살아 있는 몸이었다! 엄지 아래에서 맥이 뛰고 있었다. 그때 파포스의 영웅은 가장 벅찬 말로 베누스에게 감사를 올리고, 마침내 더는 거짓이 아닌 입술에 자기 입술을 포갰다. 소녀는 입맞춤을 느끼고 얼굴을 붉히며, 수줍은 눈을 빛 쪽으로 들어 올려 하늘과 함께 연인을 보았다."),
 '奥维德《变形记》第十卷 289–294 行':
   ("Ovid, Metamorphoses 10.289–294", "オウィディウス『変身物語』第10巻 289–294行", "오비디우스 『변신 이야기』 제10권 289–294행"),
 '很多人心里也有这样一个角色：草稿本上反复画过的人，故事里写过的名字，或者相册里一直留着、想变成另一个自己的那张自拍。TA 一直在那里，只是还没有形状。Galatea 做的事，就是把 TA 刻出来，再让 TA 睁开眼睛。':
   ("Many of us carry a character like that: someone drawn again and again in a sketchbook, a name written into a story, or the selfie you keep in your camera roll because it shows the other self you want to become. They have always been there, just without a shape. Galatea carves them out, then lets them open their eyes.",
    "多くの人の心にも、そんなキャラクターがいます。ノートに何度も描いた人、物語に書いた名前、あるいは、もうひとりの自分になりたくてアルバムに残している自撮り。ずっとそこにいるのに、まだ形がない。Galatea はその子を彫り出し、目をひらかせます。",
    "많은 사람의 마음속에도 그런 캐릭터가 있습니다. 노트에 몇 번이고 그려 본 사람, 이야기 속에 써 둔 이름, 또는 또 다른 내가 되고 싶어서 앨범에 남겨 둔 셀카. 늘 거기 있었지만 아직 형태가 없을 뿐입니다. Galatea는 그 아이를 깎아 내고, 눈을 뜨게 합니다."),
 '一共四步，只有第 3 步需要等。':
   ("Four steps. Only step 3 involves waiting.", "ステップは 4 つ。待つのはステップ 3 だけです。", "모두 네 단계입니다. 기다려야 하는 건 3단계뿐입니다."),
 '上传图片、写一句描述，或拍一张自拍':
   ("Upload images, write a description, or take a selfie", "画像をアップロード、ひとこと説明、または自撮り", "이미지를 올리거나, 설명을 쓰거나, 셀카를 찍기"),
 '拆解特征与风格': ("Breaks down the features and style", "特徴と画風を読み解く", "특징과 그림체를 분석"),
 '画出立绘和三视图，按你的话微调':
   ("Draws the illustration and three views, and fine‑tunes them from your words", "立ち絵と三面図を描き、あなたの言葉どおりに調整", "일러스트와 삼면도를 그리고, 당신의 말대로 다듬기"),
 '需要几十分钟，可以先离开，进度会自动保存':
   ("Takes tens of minutes. You can leave; progress saves automatically.", "数十分かかります。離れても進捗は自動で保存されます。", "수십 분 걸립니다. 떠나도 진행 상황은 자동으로 저장됩니다."),
 '建模、绑骨、做表情和动作':
   ("Builds the model, rigs it, makes expressions and motion", "モデル作成、ボーン設定、表情と動き", "모델링, 뼈대 설정, 표정과 동작"),
 '带进直播间，或导出 VRM': ("Takes them live, or exports a VRM", "配信ルームへ、または VRM を書き出し", "방송실로 데려가거나 VRM으로 내보내기"),
 '下面是内测里做出来的十三个角色。把鼠标放到一个人身上，听 TA 说一句话；点开可以 360° 转着看，旁边是做 TA 时用的参考图。':
   ("Thirteen characters made during the beta. Hover over one to hear a line from them; open one to turn them through 360°, next to the reference image they were made from.",
    "ベータ版で作られた 13 人のキャラクター。マウスを乗せるとひとこと話し、開くと 360° 回して見られます。横にあるのは、その子を作ったときの参考画像です。",
    "베타에서 만들어진 캐릭터 열세 명입니다. 마우스를 올리면 한마디 하고, 열면 360° 돌려 볼 수 있습니다. 옆에는 그 아이를 만들 때 쓴 참고 이미지가 있습니다."),
 '画风太像真人了？抱歉，我就长这样。':
   ("Too realistic for the art style? Sorry, this is just how I look.", "リアルすぎる？ ごめんね、これが素顔なの。", "너무 실사 같다고? 미안, 원래 이렇게 생겼어."),
 '别问船停在哪，问就是刚靠岸。':
   ("Don’t ask where the ship is. It just came in.", "船はどこかって？ ちょうど港に着いたところ。", "배가 어디 있냐고? 방금 막 들어왔어."),
 '全部模型均由 Galatea 直接生成，动作来自 Echuu 动作库。':
   ("Every model was generated directly by Galatea; the motions come from Echuu’s motion library.",
    "モデルはすべて Galatea が直接生成したもので、動きは Echuu のモーションライブラリから。",
    "모델은 모두 Galatea가 직접 생성했고, 동작은 Echuu 동작 라이브러리에서 가져왔습니다."),
 'Galatea 主视觉：两张脸贴在一起，左边是本色的角色，右边发着光':
   ("Galatea key visual: two faces pressed together, the character in her own colours on the left and glowing on the right",
    "Galatea キービジュアル：寄り添う二つの顔。左は本来の色、右は光をまとっている",
    "Galatea 키 비주얼: 맞닿은 두 얼굴, 왼쪽은 본래 색, 오른쪽은 빛난다"),
 '主视觉里是同一个角色的两面：左边已经有了形状，右边还是那道光。':
   ("The key visual shows two sides of one character: on the left she already has a shape; on the right she is still that light.",
    "キービジュアルは、ひとりのキャラクターの二つの面。左はもう形を持ち、右はまだあの光のまま。",
    "키 비주얼은 한 캐릭터의 두 얼굴입니다. 왼쪽은 이미 형태를 얻었고, 오른쪽은 아직 그 빛입니다."),
 '你和你心里的 TA，本来就是同一种东西。所以 Galatea 里的光是蓝色的、碎的、有一点过曝，像一颗星裂开时的样子。在这里，我们也用它来计量每一次让角色成形的能量。':
   ("The lines say that when you cry, everyone cries with you, as if we were all dust cut from the same star shard. You and the character in your heart are made of the same thing. So the light in Galatea is blue, broken and a little overexposed, like a star at the moment it cracks. Here, it is also how we measure the energy it takes to give each character a shape.",
    "あなたが泣くとき、みんなも一緒に泣く。まるで同じ星のかけらから切り出された塵のように、という一節です。あなたと心の中のあの子は、もともと同じものでできている。だから Galatea の光は青く、砕けていて、少し露出オーバー。星が割れる瞬間のように。ここでは、キャラクターに形を与えるたびに使うエネルギーも、この光で数えます。",
    "당신이 울 때 모두가 함께 운다, 마치 같은 별 조각에서 잘려 나온 먼지인 것처럼 — 이런 구절입니다. 당신과 마음속의 그 아이는 원래 같은 것으로 이루어져 있습니다. 그래서 Galatea의 빛은 파랗고, 부서져 있고, 조금 과하게 밝습니다. 별이 갈라지는 순간처럼. 여기서는 캐릭터에 형태를 줄 때마다 드는 에너지도 이 빛으로 셉니다."),
 '设定图很快就能画好。你确认之后的建模、绑定骨骼和做表情要更久，通常是几十分钟，页面上会显示预计剩余时间。':
   ("The character sheet is quick. Modelling, rigging and expressions after you confirm take longer, usually tens of minutes, and the page shows an estimate of the time left.",
    "設定画はすぐにできあがります。確認後のモデル作成・ボーン設定・表情づくりには時間がかかり、ふつうは数十分です。残り時間の目安はページに表示されます。",
    "설정화는 금방 나옵니다. 확인 후 모델링, 뼈대 설정, 표정 작업은 더 오래 걸려 보통 수십 분이며, 남은 예상 시간이 페이지에 표시됩니다."),
 'PNG 或 JPG，每张不超过 10 MB，最多 3 张，正面全身效果最好。不传图，用文字或自拍也可以。仅限原创或已获授权的素材。':
   ("PNG or JPG, up to 10 MB each, at most 3 images; a full-body front view works best. No image? Text or a selfie works too. Original or licensed material only.",
    "PNG または JPG、1 枚 10 MB まで、最大 3 枚。全身・正面の画像だといちばんきれいに仕上がります。画像がなくても、文章や自撮りで大丈夫です。オリジナル、または使用許諾を得た素材に限ります。",
    "PNG 또는 JPG, 한 장에 10 MB 이하, 최대 3장. 정면 전신 이미지가 가장 좋습니다. 이미지가 없어도 글이나 셀카로 할 수 있습니다. 직접 만들었거나 사용 허락을 받은 자료만 쓸 수 있습니다."),
 '角色的版权归谁？可以用别人的 IP 吗？':
   ("Who owns the rights to my character? Can I use existing IPs?", "キャラクターの権利は誰のもの？ ほかの作品の IP は使えますか？", "캐릭터의 권리는 누구에게 있나요? 다른 IP를 써도 되나요?"),
 '原创角色的所有权与使用权完全归你。我们不占有创作者的劳动成果，也不会将你上传的素材或生成的角色用于任何 AI 模型训练。':
   ("If it’s your original character, full ownership and usage rights belong to you. We never claim rights over creators’ work, and we do not use your uploads or generated characters to train AI models.",
    "オリジナルのキャラクターなら、所有権と使用権はすべてあなたのものです。私たちがクリエイターの成果を自分のものにすることはなく、あなたがアップロードした素材や生成したキャラクターを AI モデルの学習に使うこともありません。",
    "직접 만든 캐릭터라면 소유권과 사용권은 모두 당신에게 있습니다. 우리는 창작자의 결과물을 가져가지 않으며, 당신이 올린 자료나 생성한 캐릭터를 AI 모델 학습에 쓰지 않습니다."),
 '同时，我们严禁使用未经授权的第三方 IP、他人作品或肖像来生成形象。由此引发的一切版权纠纷与法律后果，均由使用者自行承担。':
   ("We strictly prohibit generating characters from unauthorized third-party IPs, copyrighted artwork, or another person’s likeness. Users bear full legal responsibility for any infringement or consequences resulting from unauthorized use.",
    "また、許諾のない第三者の IP、他人の作品や肖像からキャラクターを生成することは固く禁じています。それによって生じた著作権上の紛争や法的責任は、すべて利用者が負うものとします。",
    "또한 허락받지 않은 제3자의 IP, 다른 사람의 작품이나 초상으로 캐릭터를 생성하는 것을 엄격히 금지합니다. 이로 인해 생기는 모든 저작권 분쟁과 법적 책임은 사용자에게 있습니다."),
 '设定图可以一直改，直到你确认，确认前的修改不消耗星碎。确认之后才开始建模。':
   ("You can keep revising the character sheet until you confirm, and revisions before confirming cost no Star Shards. Modelling starts only after you confirm.",
    "設定画は確認するまで何度でも直せます。確認前の修正に星のかけらはかかりません。モデル作成は確認してから始まります。",
    "설정화는 확인할 때까지 계속 고칠 수 있고, 확인 전 수정에는 별 조각이 들지 않습니다. 모델링은 확인한 뒤에 시작됩니다."),
 '可以。角色保存在你的账户里，除了在 Echuu 直接开播，也可以随时下载通用 VRM 文件，带去任何支持 VRM 的软件里使用。':
   ("Yes. Characters are saved to your account. Besides going live in Echuu, you can download a standard VRM file at any time and use it in any software that supports VRM.",
    "はい。キャラクターはアカウントに保存されます。Echuu でそのまま配信できるほか、汎用の VRM ファイルをいつでもダウンロードして、VRM 対応のソフトで使えます。",
    "네. 캐릭터는 계정에 저장됩니다. Echuu에서 바로 방송할 수 있고, 범용 VRM 파일을 언제든 내려받아 VRM을 지원하는 어떤 소프트웨어에서든 쓸 수 있습니다."),
})
