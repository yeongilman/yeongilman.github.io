// 은혜 한 스푼: 유튜브 '은혜한스푼' 채널(@yehome09)의 짧은 영상.
// 영상 하나에 한 줄입니다. [유튜브 번호, 올린 날, 제목, 길이(초)]   그림은 img/spoon/<유튜브 번호>.jpg
// 적힌 순서 그대로 보이며 맨 위가 가장 새 영상입니다. 순서는 유튜브 채널을 따릅니다(같은 날 여러 개가 올라오므로 날짜로 정하지 않습니다).
// 새 영상은 `node tools/spoon.mjs` 가 채널을 읽어 줄과 그림을 더하고 앱을 다시 만듭니다(올리지는 않습니다).
export const SPOON = {
  channel: 'UCyRfEbydmN0zM0C7S2WIGig',
  shorts: 'https://www.youtube.com/@yehome09/shorts',
  list: [
    ["Gpv_PVIUukQ", "2026-12-29", "올 한 해 이룬 게 없어도 괜찮은 이유", 42],
    ["D99vHObUaCQ", "2026-12-29", "치매 걸린 어머니가 끝내 잊지 못한 한 가지", 44],
    ["PWwfPoNuSiU", "2026-12-29", "분식집의 형과 아버지", 43],
  ]
};
