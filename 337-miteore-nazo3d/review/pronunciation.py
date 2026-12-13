"""Speech-only normalization: displayed dialogue remains unchanged."""
import re
READINGS={'妖怪市':'ようかいいち','剛腕':'ごうわん','天響':'てんきょう','星辰':'せいしん','星盤':'せいばん','三印':'さんいん','五行':'ごぎょう','仙人山':'せんにんざん','撞木':'しゅもく','師匠':'ししょう','弟子':'でし','商人':'しょうにん','修行':'しゅぎょう','帰り':'かえり','通る':'とおる','通って':'とおって','通して':'とおして','通さん':'とおさん','通ります':'とおります','通ずる':'つうずる','八卦':'はっけ','勾玉':'まがたま','祠':'ほこら','鳴子':'なるこ','氵':'さんずい','四升':'よんしょう','五升':'ごしょう','三升':'さんしょう','二升':'にしょう','太刀筋':'たちすじ','百鬼':'ひゃっき','提灯':'ちょうちん'}
def spoken(text):
 for n,word in [(0,"まだ一つもありません"),(1,"ひとつです"),(2,"ふたつです")]:text=text.replace(f"いま {n} / 3。",f"いま、三つのうち、{word}。")
 text=text.replace('水の理（ことわり）','水のことわり').replace('氵（さんずい）','さんずい').replace('小鐘','小さな鐘').replace('大鐘','大きな鐘').replace('真は','まことは').replace('水車の升','水車のます').replace('升へ注ぐ','ますへ注ぐ')
 for old,new in READINGS.items():text=text.replace(old,new)
 text=text.replace('木→火→土→金→水','もく、か、ど、きん、すい').replace('木・火・土・金・水','もく、か、ど、きん、すい')
 text=text.replace('弟・ヒント','でし、ヒント').replace('Ａ','エー').replace('Aボタン','エーボタン')
 text=re.sub(r'(\d+)\s*/\s*3',r'三つのうち、\1つ',text)
 text=re.sub(r'(\d+)文',r'\1もん',text)
 text=text.replace('左−右','左ひく右').replace('−','ひく').replace('=','は').replace('＝','は').replace('→','、')
 text=re.sub(r'(?<!\d)-(\d+)',r'マイナス\1',text)
 text=text.replace('外は東、中は南、内は西','外は東、真ん中は南、内は西').replace('台、左、右、台','台、左、右、台')
 text=re.sub(r'[✨「」（）]','',text).replace('\n','、').replace('…','、').replace('／','、').replace('・','、')
 return re.sub(r'[、。]+([。！？!?])',r'\1',re.sub(r'、+','、',text)).strip('、')
