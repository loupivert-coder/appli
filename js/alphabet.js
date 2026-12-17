// Alphabet zhuyin et tons : utilisé par l'appli et par scripts/generate-audio.mjs.
// Chaque symbole est accompagné d'un caractère d'exemple qui se lit avec ce son.
export const ini = [['ㄅ','b','玻'],['ㄆ','p','坡'],['ㄇ','m','摸'],['ㄈ','f','佛'],['ㄉ','d','得'],['ㄊ','t','特'],['ㄋ','n','訥'],['ㄌ','l','勒'],['ㄍ','g','哥'],['ㄎ','k','科'],['ㄏ','h','喝'],['ㄐ','j','基'],['ㄑ','q','欺'],['ㄒ','x','希'],['ㄓ','zh','知'],['ㄔ','ch','吃'],['ㄕ','sh','詩'],['ㄖ','r','日'],['ㄗ','z','資'],['ㄘ','c','雌'],['ㄙ','s','思']];
export const med = [['ㄧ','i / y','衣'],['ㄨ','u / w','烏'],['ㄩ','ü / yu','迂']];
export const fin = [['ㄚ','a','啊'],['ㄛ','o','喔'],['ㄜ','e','鵝'],['ㄝ','ê','耶'],['ㄞ','ai','哀'],['ㄟ','ei','欸'],['ㄠ','ao','熬'],['ㄡ','ou','歐'],['ㄢ','an','安'],['ㄣ','en','恩'],['ㄤ','ang','昂'],['ㄥ','eng','鞥'],['ㄦ','er','兒']];
export const tones = [['媽','ㄇㄚ','mā','1er ton, sans signe : haut et plat'],['麻','ㄇㄚˊ','má','2e ton ˊ : montant'],['馬','ㄇㄚˇ','mǎ','3e ton ˇ : bas (à Taïwan, il remonte rarement)'],['罵','ㄇㄚˋ','mà','4e ton ˋ : descendant, sec'],['嗎','˙ㄇㄚ','ma','ton neutre ˙ : léger et court']];
// syllabes d'entraînement aux tons (un mot réel par ton)
export const toneDrill = [
  ['媽','ㄇㄚ','mā','maman'],['麻','ㄇㄚˊ','má','chanvre'],['馬','ㄇㄚˇ','mǎ','cheval'],['罵','ㄇㄚˋ','mà','gronder'],
  ['湯','ㄊㄤ','tāng','soupe'],['糖','ㄊㄤˊ','táng','sucre'],['躺','ㄊㄤˇ','tǎng','s’allonger'],['燙','ㄊㄤˋ','tàng','brûlant'],
  ['衣','ㄧ','yī','vêtement'],['姨','ㄧˊ','yí','tante'],['椅','ㄧˇ','yǐ','chaise'],['意','ㄧˋ','yì','idée'],
  ['書','ㄕㄨ','shū','livre'],['熟','ㄕㄨˊ','shú','mûr, cuit'],['鼠','ㄕㄨˇ','shǔ','souris'],['樹','ㄕㄨˋ','shù','arbre']
].map(([h, z, p, f]) => ({ id: '', h, z, p, f }));
