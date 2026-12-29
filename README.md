# NL1

เว็บทบทวนส่วนตัว เปิดที่ https://miwegonn.github.io/nl-1-2/ แล้วเข้าด้วยบัญชี Google ที่ได้รับอนุญาต

เนื้อหาอยู่ใน `data.bin` ซึ่งเข้ารหัสไว้

ซิงก์ข้ามเครื่องใช้ Firebase โปรเจกต์ `miw-nl1` (Google login + Firestore) กฎการเข้าถึงอยู่ใน `firestore.rules` เปิดได้เฉพาะอีเมลที่อยู่ใน collection `allow` และแต่ละบัญชีเห็นเฉพาะความคืบหน้าของตัวเอง
