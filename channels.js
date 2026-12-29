// Danh sách kênh. Mỗi kênh có một kiểu phát (type):
//   hls  : luồng do chính đài phát trên máy chủ của đài
//   yt   : phát trực tiếp trên kênh YouTube chính thức (id = mã video, handle = tên kênh)
//   web  : trang xem trực tuyến chính thức của đài, hiện ngay trong app
//   link : đài không cho nhúng hoặc cần tài khoản, app mở trang chính thức
const vtv = (n, name, slug) => ({ n, name, group: "vn", type: "web", src: "https://vtvgo.vn/channel/" + slug, via: "VTVgo" });
const htv = (n, name, path) => ({ n, name, group: "vn", type: "web", src: "https://hplus.com.vn/" + path, via: "HTV" });
const thvl = (n, name, slug) => ({ n, name, group: "vn", type: "web", src: "https://www.thvli.vn/live/" + slug, via: "THVLi" });
const FPT = { label: "FPT Play", url: "https://fptplay.vn/" };
const TV360 = { label: "TV360", url: "https://tv360.vn/" };

window.CHANNELS = [
  vtv(1, "VTV1", "vtv1"), vtv(2, "VTV2", "vtv2"), vtv(3, "VTV3", "vtv3"), vtv(4, "VTV4", "vtv4"),
  vtv(5, "VTV5", "vtv5"), vtv(6, "VTV6", "vtv6"), vtv(7, "VTV7", "vtv7"), vtv(8, "VTV8", "vtv8"),
  vtv(9, "VTV9", "vtv9"), vtv(10, "VTV10", "vtv10"),
  vtv(11, "Vietnam Today", "vietnam-today"),
  vtv(12, "Hà Nội 1", "truyen-hinh-ha-noi-1"),
  htv(17, "HTV7", "xem-kenh-htv7-hd-256.html"), htv(19, "HTV9", "xem-kenh-htv9-hd-2667.html"),
  htv(20, "HTV2", "xem-kenh-htv2-hd-2669.html"), htv(21, "HTV3", "xem-kenh-htv3-2535.html"),
  htv(22, "HTV Thể thao", "xem-kenh-htv-the-thao-hd-4009.html"),
  thvl(31, "THVL1", "thvl1-hd"),
  { n: 40, name: "ANTV", group: "vn", type: "web", src: "https://hplus.com.vn/xem-kenh-antv-hd-73411.html", via: "HTV" },
  { n: 41, name: "Quốc phòng Việt Nam", group: "vn", type: "hls", src: "https://qpvn.vn/live/qpvn/master.m3u8", site: "https://qpvn.vn/", via: "qpvn.vn" },
  { n: 51, name: "Cần Thơ 1", group: "vn", type: "hls", src: "https://live.canthotv.vn/live/tv/chunklist.m3u8", site: "https://canthotv.vn/", via: "canthotv.vn" },
  { n: 52, name: "Cần Thơ 2", group: "vn", type: "hls", src: "https://live.canthotv.vn/cs2/live.stream/playlist.m3u8", site: "https://canthotv.vn/", via: "canthotv.vn" },
  { n: 53, name: "Cần Thơ 3", group: "vn", type: "hls", src: "https://live.canthotv.vn/cs3/tv/chunklist.m3u8", site: "https://canthotv.vn/", via: "canthotv.vn" },
  { n: 54, name: "Đắk Lắk", group: "vn", type: "hls", src: "https://cdn.drt.vn/live/285a27750861b964c27af22091662a74f2f/chunklist.m3u8", site: "https://drt.vn/", via: "drt.vn" },
  { n: 55, name: "Lào Cai", group: "vn", type: "hls", src: "https://live.baolaocai.vn/channel2/stream.m3u8", site: "https://baolaocai.vn/", via: "baolaocai.vn" },
  { n: 56, name: "Thái Nguyên", group: "vn", type: "hls", src: "https://streaming.thainguyentv.vn/hls/livestream.m3u8", site: "https://thainguyentv.vn/", via: "thainguyentv.vn" },
  { n: 57, name: "Lạng Sơn", group: "vn", type: "hls", src: "https://stream.langsontv.vn/live/285c78da0c246524c90917842f8de03bd21/playlist.m3u8", site: "https://langsontv.vn/", via: "langsontv.vn" },

  { n: 101, name: "CNN Headlines", group: "qt", type: "yt", id: "GotlA1KKWoo", handle: "CNN", note: "Bản tin 24/7 miễn phí của CNN. Kênh CNN International đầy đủ cần gói trả phí." },
  { n: 102, name: "BBC News", group: "qt", type: "link", note: "BBC không phát miễn phí cả kênh ở Việt Nam. YouTube của BBC chỉ trực tiếp khi có sự kiện lớn; kênh đầy đủ nằm trong gói trả phí.", links: [{ label: "BBC trên YouTube", url: "https://www.youtube.com/@BBCNews/live" }, FPT] },
  { n: 103, name: "HBO", group: "qt", type: "link", note: "Cần tài khoản trả phí. HBO Max bán trực tiếp tại Việt Nam, hoặc xem kênh HBO trong gói của FPT Play, TV360.", links: [{ label: "HBO Max", url: "https://www.hbomax.com/vn/vi" }, FPT, TV360] },
  { n: 104, name: "AXN", group: "qt", type: "link", note: "Cần gói trả phí. AXN không có luồng xem miễn phí chính thức.", links: [FPT, TV360] },
  { n: 105, name: "Discovery", group: "qt", type: "yt", id: "8Hn2encxJN4", handle: "Discovery", note: "Luồng phát liên tục miễn phí của Discovery trên YouTube, khác với kênh Discovery trên truyền hình cáp." },
  { n: 106, name: "Al Jazeera", group: "qt", type: "yt", id: "gCNeDWCI0vo", handle: "aljazeeraenglish" },
  { n: 107, name: "DW English", group: "qt", type: "hls", src: "https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/master.m3u8", site: "https://www.dw.com/", via: "DW" },
  { n: 108, name: "France 24", group: "qt", type: "hls", src: "https://live.france24.com/hls/live/2037218/F24_EN_HI_HLS/master_5000.m3u8", site: "https://www.france24.com/en/live", via: "France 24" },
  { n: 109, name: "Euronews", group: "qt", type: "yt", id: "pykpO5kQJ98", handle: "euronews" },
  { n: 110, name: "Sky News", group: "qt", type: "yt", id: "53SxFKpbKDE", handle: "SkyNews" },
  { n: 111, name: "NBC News NOW", group: "qt", type: "yt", id: "VfsWlxA6zs0", handle: "NBCNews" },
  { n: 112, name: "ABC News Live", group: "qt", type: "yt", id: "Cc3wriUG2w8", handle: "ABCNews" },
  { n: 113, name: "CNA", group: "qt", type: "yt", id: "-PWMxjBgr0k", handle: "channelnewsasia" },
  { n: 114, name: "NHK World", group: "qt", type: "yt", id: "IimtbuqYIE8", handle: "NHKWORLDJAPAN" },
  { n: 115, name: "TRT World", group: "qt", type: "yt", id: "inJSphFFhaw", handle: "trtworld" },

  { n: 201, name: "Первый канал", alt: "1 kanal pervyj channel one kenh 1 nga", group: "ru", type: "link", note: "Đài chỉ cho xem trên trang của mình, không cho app khác nhúng. Xem trực tiếp tại 1tv.ru.", links: [{ label: "1tv.ru", url: "https://www.1tv.ru/live" }] },
  { n: 202, name: "DW на русском", alt: "dw tieng nga", group: "ru", type: "hls", src: "https://dwamdstream110.akamaized.net/hls/live/2017971/dwstream110/master.m3u8", site: "https://www.dw.com/ru/", via: "DW" },
  { n: 203, name: "Мир 24", alt: "mir 24 tin tuc nga", group: "ru", type: "hls", src: "https://hls-mirtv.cdnvideo.ru/mirtv-parampublish/mir24_2500/playlist.m3u8", site: "https://mir24.tv/", via: "mir24.tv" },
  { n: 204, name: "Мир", alt: "mir tv giai tri phim nga", group: "ru", type: "hls", src: "https://hls-mirtv.cdnvideo.ru/mirtv-parampublish/mirtv_2500/playlist.m3u8", site: "https://mirtv.ru/", via: "mirtv.ru" },
  { n: 205, name: "РБК", alt: "rbk rbc kinh te tin tuc nga", group: "ru", type: "hls", src: "https://online-video.rbc.ru/online/rbctv.m3u8", site: "https://tv.rbc.ru/", via: "rbc.ru" },
  { n: 206, name: "Euronews на русском", alt: "euronews tieng nga", group: "ru", type: "hls", src: "https://cdn-euronews.akamaized.net/live/eds/euronews-ru/25071/index.m3u8", site: "https://ru.euronews.com/", via: "Euronews" },
  { n: 207, name: "RTД", alt: "rtd rt documentary phim tai lieu nga", group: "ru", type: "hls", src: "https://rt-doc.rttv.com/dvr/rtdru/playlist.m3u8", site: "https://doc.rt.com/", via: "RTД" },
  { n: 208, name: "Звезда", alt: "zvezda ngoi sao nga", group: "ru", type: "hls", src: "https://tvzvezda.bonus-tv.ru/cdn/tvzvezda/playlist.m3u8", site: "https://tvzvezda.ru/", via: "tvzvezda.ru" },
  { n: 209, name: "360°", alt: "360 moskva moscow nga", group: "ru", type: "hls", src: "https://cdn-evacoder-tv.facecast.io/evacoder_hls_hi/CkxfR1xNUAJwTgtXTBZTAJli/index.m3u8", site: "https://360.ru/", via: "360.ru" },
];
