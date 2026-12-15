АЖИЛЛУУЛАХ ЗААВАР

А. Энгийн арга (сервергүй)
   index.html дээр давхар дарна. Өгөгдөл browser-т хадгалагдана.

Б. Сервертэй арга
   1. nodejs.org-оос Node.js (LTS) суулгана.
   2. VS Code-д talyn-kofe хавтсыг нээгээд Terminal > New Terminal.
   3. node server.js
   4. Browser-т http://localhost:3000 гэж бичнэ. Зогсоох: Ctrl+C
   Админ: http://localhost:3000/admin.html
   Админы нууц үг: admin123
   Өөрчлөх (PowerShell): $env:ADMIN_PASSWORD="шинэ"; node server.js
   Өөрчлөх (Mac/Linux):  ADMIN_PASSWORD=шинэ node server.js
   Анхаар: сервергүй горимын нууц үг код дотор харагддаг тул жинхэнэ хамгаалалт биш.
