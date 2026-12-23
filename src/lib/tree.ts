export type TreeStage = {
    id: string;
    name: string;
    minMinutes: number;
    maxMinutes: number;
    symbol: string;
    image?: string;
    description: string;
};

export const TREE_STAGES: TreeStage[] = [
    { id: 'seed', name: 'เมล็ดพันธุ์', minMinutes: 0, maxMinutes: 29, symbol: '⚫', description: 'ศักยภาพที่รอการเติบโต' },
    { id: 'germinating', name: 'งอกงาม', minMinutes: 30, maxMinutes: 59, symbol: '🌱', description: 'ชีวิตเริ่มต้นขึ้น' },
    { id: 'seedling', name: 'ต้นกล้าอ่อน', minMinutes: 60, maxMinutes: 99, symbol: '🌿', description: 'ใบเล็กๆ เริ่มผลิ' },
    { id: 'sprout', name: 'ต้นกล้า', minMinutes: 100, maxMinutes: 199, symbol: '🌾', description: 'ลำต้นแข็งแรงขึ้น' },
    { id: 'sapling', name: 'ต้นอ่อน', minMinutes: 200, maxMinutes: 399, symbol: '🪴', description: 'เริ่มหยั่งรากลงดิน' },
    { id: 'young', name: 'ต้นไม้วัยเยาว์', minMinutes: 400, maxMinutes: 699, symbol: '🌲', description: 'ยืนต้นอย่างมั่นคง' },
    { id: 'growing', name: 'ต้นไม้กำลังเติบโต', minMinutes: 700, maxMinutes: 999, symbol: '🌳', description: 'กิ่งก้านแผ่กว้าง' },
    { id: 'mature', name: 'ต้นไม้ใหญ่', minMinutes: 1000, maxMinutes: 1499, symbol: '🌴', description: 'แข็งแรง มั่นคง และให้ร่มเงา' },
    { id: 'strong', name: 'ต้นไม้แกร่ง', minMinutes: 1500, maxMinutes: 1999, symbol: '🎋', image: '/images/ranks/strong.webp', description: 'ทนทานต่อทุกสภาวะ' },
    { id: 'blossoming', name: 'ต้นไม้ผลิดอก', minMinutes: 2000, maxMinutes: 2499, symbol: '🌸', image: '/images/ranks/blossoming.webp', description: 'เปล่งประกายความงาม' },
    { id: 'flowering', name: 'ต้นไม้บานสะพรั่ง', minMinutes: 2500, maxMinutes: 2999, symbol: '🌺', image: '/images/ranks/flowering.webp', description: 'ความงามที่สมบูรณ์แบบ' },
    { id: 'fruitful', name: 'ต้นไม้ติดผล', minMinutes: 3000, maxMinutes: 3499, symbol: '🍎', image: '/images/ranks/fruitful.webp', description: 'ให้ผลแก่ผู้อื่น' },
    { id: 'ancient', name: 'ต้นไม้โบราณ', minMinutes: 3500, maxMinutes: 3999, symbol: '🌳🏔️', image: '/images/ranks/ancient.webp', description: 'ภูมิปัญญาแห่งกาลเวลา' },
    { id: 'sacred', name: 'ต้นไม้ศักดิ์สิทธิ์', minMinutes: 4000, maxMinutes: 4499, symbol: '✨🌳✨', description: 'สัญลักษณ์แห่งปัญญาและการเชื่อมโยงอันลึกซึ้ง' },
    { id: 'clarity', name: 'ต้นไม้แห่งความกระจ่าง', minMinutes: 4500, maxMinutes: 6499, symbol: '⚪🌳', description: 'จิตใจเริ่มใสบริสุทธิ์เหมือนหยาดน้ำค้าง' },
    { id: 'bodhi', name: 'มหาโพธิ์แห่งปัญญา', minMinutes: 6500, maxMinutes: 8499, symbol: '🧘🌳', image: '/images/ranks/bodhi.webp', description: 'การตระหนักรู้เริ่มหยั่งรากลึกเกินกว่าโลกภายนอก' },
    { id: 'crystal', name: 'ต้นไม้หัวใจเพชร', minMinutes: 8500, maxMinutes: 10499, symbol: '💎🌳', image: '/images/ranks/crystal.webp', description: 'จิตใจมั่นคงและบริสุทธิ์ประดุจเพชรที่เจียระไนแล้ว' },
    { id: 'golden', name: 'พฤกษารัศมีทอง', minMinutes: 10500, maxMinutes: 12499, symbol: '🟡🌳', image: '/images/ranks/golden.webp', description: 'แผ่เมตตาและพลังบวกออกสู่ทุกสรรพสิ่ง' },
    { id: 'lotus', name: 'ต้นบัวสถิตวิญญาณ', minMinutes: 12500, maxMinutes: 14499, symbol: '🪷🌳', image: '/images/ranks/lotus.webp', description: 'ความสงบภายในที่เบ่งบานอยู่เหนือกิเลสทั้งปวง' },
    { id: 'phoenix', name: 'สนฟีนิกซ์นิรันดร์', minMinutes: 14500, maxMinutes: 16499, symbol: '🔥🌲', image: '/images/ranks/phoenix.webp', description: 'การเกิดใหม่ของจิตวิญญาณที่ไม่มีวันดับสูญ' },
    { id: 'celestial', name: 'ผู้พิทักษ์ดาราจักร', minMinutes: 16500, maxMinutes: 18499, symbol: '🌌🌿', image: '/images/ranks/celestial.webp', description: 'จิตเชื่อมโยงกับจังหวะของดวงดาวและจักรวาล' },
    { id: 'infinity', name: 'รากเหง้าไร้กาลเวลา', minMinutes: 18500, maxMinutes: 20499, symbol: '♾️🌳', image: '/images/ranks/infinity.webp', description: 'การดำรงอยู่เหนือกาลเวลาและสถานที่' },
    { id: 'divine', name: 'มหาพฤกษาแสงทิพย์', minMinutes: 20500, maxMinutes: 22499, symbol: '☀️🌳', image: '/images/ranks/divine.webp', description: 'กลายเป็นหนึ่งเดียวกับแสงสว่างแห่งปัญญาขั้นสูง' },
    { id: 'universal', name: 'หัวใจแห่งเอกภพ', minMinutes: 22500, maxMinutes: Infinity, symbol: '✨🌌🧘✨', image: '/images/ranks/universal.webp', description: 'สัจธรรมสูงสุด: ความว่างที่เป็นทุกสรรพสิ่ง' },
];

export const SLEEP_TREE_STAGES: TreeStage[] = [
    { id: 'dream_seed', name: 'เมล็ดพันธุ์แห่งฝัน', minMinutes: 0, maxMinutes: 1439, symbol: '💤⚫', description: 'จุดเริ่มต้นของการพักผ่อน' },
    { id: 'dream_sprout', name: 'ต้นกล้าแห่งนิทรา', minMinutes: 1440, maxMinutes: 4319, symbol: '💤🌱', description: 'การนอนหลับเริ่มหยั่งราก' },
    { id: 'restful_sapling', name: 'ต้นอ่อนผ่อนคลาย', minMinutes: 4320, maxMinutes: 10079, symbol: '💤🌿', description: 'พักผ่อนอย่างสม่ำเสมอ' },
    { id: 'deep_root', name: 'รากลึกหลับสบาย', minMinutes: 10080, maxMinutes: 21599, symbol: '💤🪴', description: 'การนอนที่มีคุณภาพ' },
    { id: 'slumber_tree', name: 'ต้นไม้แห่งการหลับใหล', minMinutes: 21600, maxMinutes: 43199, symbol: '💤🌲', description: 'เติบโตด้วยการพักผ่อนที่ดี' },
    { id: 'dream_canopy', name: 'ร่มเงาแห่งความฝัน', minMinutes: 43200, maxMinutes: 129599, symbol: '💤🌳', description: 'คุ้มครองค่ำคืนอันยาวนาน' },
    { id: 'night_guardian', name: 'ผู้พิทักษ์ราตรี', minMinutes: 129600, maxMinutes: 259199, symbol: '💤🦉🌳', image: '/images/ranks/celestial.webp', description: 'เฝ้ามองยามค่ำคืน' },
    { id: 'eternal_rest', name: 'นิรันดร์นิทรา', minMinutes: 259200, maxMinutes: Infinity, symbol: '✨💤🌳✨', image: '/images/ranks/universal.webp', description: 'ความสงบสุขที่แท้จริง' },
];

export function getTreeStageById(id: string | undefined): TreeStage | undefined {
    if (!id) return undefined;
    return TREE_STAGES.find(stage => stage.id === id);
}

export function getTreeStage(totalMinutes: number): TreeStage {
    return TREE_STAGES.find(stage => totalMinutes >= stage.minMinutes && totalMinutes <= stage.maxMinutes) || TREE_STAGES[TREE_STAGES.length - 1];
}

export function getSleepTreeStage(totalMinutes: number): TreeStage {
    return SLEEP_TREE_STAGES.find(stage => totalMinutes >= stage.minMinutes && totalMinutes <= stage.maxMinutes) || SLEEP_TREE_STAGES[SLEEP_TREE_STAGES.length - 1];
}
