// Kho câu trả lời cho chatbot (khoảng 500 câu): mỗi dòng "nhóm|câu hỏi mẫu|câu trả lời|bộ lọc món gợi ý".
// Nhóm: baby (trẻ em), elder (người già), pregnant (bà bầu), diet (ăn kiêng, giảm cân), veg (ăn chay), health (bệnh mạn tính),
// busy (ít thời gian), family (cả nhà), shop (mua hàng). Bộ lọc: G=nhóm món, D=chế độ, kcal<n, time<=n, meal=B|L|D, P=đạm, sku=mã, "-" = không gợi ý món.
// Nội dung dinh dưỡng chỉ để tham khảo, không thay cho lời khuyên của bác sĩ.
const KB_TEXT = `
baby|Bé mấy tháng thì bắt đầu ăn dặm?|Nên bắt đầu ăn dặm khi bé tròn 6 tháng, ngồi vững có hỗ trợ và hết phản xạ đẩy lưỡi. Bắt đầu bằng cháo/bột loãng 1 bữa/ngày, mỗi lần 1 món mới để theo dõi dị ứng.|meal=B
baby|Bé ăn dặm nên ăn gì đầu tiên?|Món đầu tiên nên là cháo trắng rây hoặc bột gạo, sau đó thêm rau củ ngọt dễ ăn như bí đỏ, cà rốt, khoai lang nghiền. Mỗi món mới thử 3 ngày rồi mới thêm món khác.|
baby|Thực đơn ăn dặm cho bé 6 tháng|Bé 6 tháng: 1 bữa cháo rây/bột loãng mỗi ngày (2–3 thìa, tăng dần), xen kẽ bí đỏ, cà rốt, khoai lang nghiền. Sữa mẹ/sữa công thức vẫn là nguồn chính. Chưa cần nêm muối, đường.|
baby|Thực đơn cho bé 7 đến 9 tháng|Bé 7–9 tháng: 2 bữa cháo đặc dần/ngày, thêm đạm nghiền nhuyễn (thịt gà, thịt heo nạc, cá, lòng đỏ trứng) 10–20g/bữa, kèm rau xanh xay. Thêm 1 thìa dầu ăn vào cháo để hấp thu vitamin.|
baby|Bé 1 tuổi ăn gì?|Bé 1 tuổi ăn 3 bữa chính (cháo đặc, cơm nát) và 1–2 bữa phụ (trái cây, sữa chua). Mỗi bữa có tinh bột, đạm, rau và chút dầu. Có thể ăn trứng nguyên quả chín kỹ, cá, thịt băm.|G=baby
baby|Bé 2 tuổi nên ăn gì cho đủ chất?|Bé 2 tuổi ăn cơm nát cùng gia đình, chia 3 bữa chính và 2 bữa phụ. Mỗi ngày nên có 1 phần đạm (thịt, cá, trứng, đậu), rau xanh, trái cây và khoảng 500ml sữa. Nêm nhạt hơn người lớn.|G=baby
baby|Trẻ 3 tuổi biếng ăn phải làm sao?|Cho bé ăn đúng giờ, mỗi bữa không quá 30 phút, không ép, không cho ăn vặt sát bữa. Đổi cách chế biến, cắt tạo hình đẹp, cho bé tự xúc. Nếu bé sụt cân hoặc chậm lớn, hãy đưa đi khám dinh dưỡng.|G=baby
baby|Trẻ em ăn gì để tăng chiều cao?|Chiều cao cần đủ canxi (sữa, sữa chua, đậu phụ, rau xanh đậm), đạm (trứng, cá, thịt) và vitamin D (tắm nắng sáng). Kết hợp ngủ sớm, vận động ngoài trời. Hạn chế nước ngọt có ga.|G=baby
baby|Trẻ em ăn gì để tăng cân?|Tăng năng lượng trong từng bữa: thêm dầu ô liu vào cháo/cơm, chọn món giàu đạm như trứng, cá hồi, thịt băm, bữa phụ bằng chuối, bơ, sữa. Chia nhiều bữa nhỏ thay vì ép ăn nhiều một lần.|G=baby
baby|Bé bị táo bón nên ăn gì?|Cho bé uống đủ nước, tăng rau xanh (rau ngót, mồng tơi, cải), khoai lang, chuối chín, đu đủ. Giảm bột tinh, giảm sữa đặc. Nếu bé đau bụng nhiều hoặc phân có máu, hãy đi khám.|G=baby
baby|Bé bị tiêu chảy nên ăn gì?|Tiếp tục cho bú/ăn, chia nhỏ bữa. Ưu tiên cháo trắng, cháo cà rốt, chuối chín, bù nước bằng oresol pha đúng hướng dẫn. Tránh đồ nhiều dầu mỡ, nước ngọt. Đi khám nếu bé lừ đừ, khóc không có nước mắt.|G=baby
baby|Bé bị ốm sốt nên ăn gì?|Cho bé ăn mềm, lỏng, dễ tiêu như cháo gà, súp bí đỏ, súp khoai tây, chia nhiều bữa nhỏ và uống nhiều nước. Bổ sung trái cây giàu vitamin C. Không kiêng tắm, kiêng gió quá mức.|G=baby
baby|Bé ăn dặm có cần nêm muối không?|Trẻ dưới 1 tuổi không cần nêm muối, nước mắm, hạt nêm vì thận còn non và vị tự nhiên của thực phẩm là đủ. Từ 1 tuổi có thể nêm rất nhạt, khoảng 1/3 mức của người lớn.|
baby|Bé dưới 1 tuổi ăn mật ong được không?|Không. Trẻ dưới 12 tháng không được ăn mật ong (kể cả nấu chín) vì nguy cơ ngộ độc botulinum. Từ 1 tuổi trở lên có thể dùng một lượng nhỏ.|-
baby|Bé mấy tháng ăn được trứng?|Bé từ 6–7 tháng có thể ăn lòng đỏ trứng chín kỹ, bắt đầu 1/4 lòng đỏ. Lòng trắng có thể thử từ 8–12 tháng. Trứng phải chín hẳn, theo dõi dị ứng trong 2–3 ngày đầu.|G=baby
baby|Bé mấy tháng ăn được tôm cua?|Có thể cho bé thử tôm từ 7–8 tháng, nấu chín kỹ, xay nhuyễn, lượng nhỏ. Hải sản dễ gây dị ứng nên thử buổi sáng và theo dõi phát ban, nôn, khó thở. Gia đình có tiền sử dị ứng nên hỏi bác sĩ trước.|G=baby
baby|Bé ăn cá được không?|Được. Cá giàu đạm và DHA tốt cho não. Bé 7 tháng có thể ăn cá basa, cá hồi hấp chín, gỡ sạch xương, tán nhuyễn. Nên ăn 2–3 bữa cá mỗi tuần, tránh cá có nhiều thủy ngân như cá kiếm, cá thu vua.|G=baby
baby|Bé có ăn thịt bò được không?|Được, từ 7 tháng. Thịt bò giàu sắt và kẽm giúp phòng thiếu máu. Chọn phần thăn mềm, xay nhuyễn, nấu chín kỹ cùng cháo, 2–3 bữa/tuần.|G=baby
baby|Bé bị dị ứng sữa bò thì ăn gì?|Thay sữa bò bằng sữa công thức đạm thủy phân theo chỉ định bác sĩ. Bổ sung canxi từ đậu phụ, rau xanh đậm, cá. Không tự ý thay bằng sữa hạt cho trẻ dưới 1 tuổi vì không đủ dinh dưỡng.|G=baby
baby|Bé bị thiếu máu thiếu sắt nên ăn gì?|Ưu tiên thực phẩm giàu sắt dễ hấp thu: thịt bò, thịt heo nạc, lòng đỏ trứng, cá. Ăn kèm rau quả giàu vitamin C (cà chua, ớt chuông, cam) để hấp thu sắt tốt hơn. Không uống sữa ngay sau bữa giàu sắt.|G=baby
baby|Bé hay bị ho, sổ mũi thì ăn gì?|Cho bé ăn ấm, mềm như cháo gà gừng, súp rau củ, uống đủ nước ấm. Tăng trái cây giàu vitamin C. Từ 1 tuổi có thể pha chút mật ong với nước ấm để dịu ho.|G=baby
baby|Bữa phụ cho bé nên ăn gì?|Bữa phụ nên nhẹ, cách bữa chính 2 tiếng: chuối, bơ dầm, xoài chín, khoai lang hấp, sữa chua, bánh flan tự làm. Tránh bánh kẹo ngọt, nước ngọt vì làm bé no giả.|G=baby
baby|Bé có nên uống nước trái cây không?|Trẻ dưới 1 tuổi không nên uống nước ép. Trẻ lớn hơn ưu tiên ăn cả quả để có chất xơ; nếu uống nước ép thì không quá 120ml/ngày và không thêm đường.|-
baby|Cách nấu cháo cho bé không bị nhạt|Nấu cháo bằng nước hầm rau củ hoặc xương, thêm rau củ ngọt tự nhiên (bí đỏ, cà rốt, bắp), cho 1 thìa dầu ô liu/dầu ăn dặm khi tắt bếp. Không cần thêm muối, đường cho bé dưới 1 tuổi.|G=baby
baby|Bé lười ăn rau phải làm sao?|Xay rau trộn vào cháo, làm trứng cuộn rau củ, súp, bánh rau; cắt rau củ hình ngộ nghĩnh; cho bé cùng nhặt rau. Người lớn ăn rau trước mặt bé để bé bắt chước. Kiên trì cho thử 8–10 lần.|G=baby
baby|Trẻ em ăn gì để thông minh, phát triển não?|Não cần DHA (cá hồi, cá basa, trứng), sắt (thịt bò, thịt heo nạc), kẽm, choline (lòng đỏ trứng) và đủ năng lượng. Cho bé ăn cá 2–3 lần/tuần và một quả trứng mỗi ngày nếu không dị ứng.|G=baby
baby|Bé mọc răng nên ăn gì?|Khi mọc răng, bé hay đau nướu nên chọn đồ mềm, mát: cháo, súp, sữa chua, chuối dầm, bí đỏ nghiền. Có thể cho bé gặm cà rốt hấp mềm (luôn có người lớn trông).|G=baby
baby|Bé tự ăn bằng tay BLW nên cho ăn gì?|Ăn dặm tự chỉ huy: rau củ hấp mềm cắt thanh dài cỡ ngón tay (khoai lang, cà rốt, bông cải), chuối, bơ, trứng chiên mỏng. Đồ ăn phải mềm đến mức bóp nát bằng hai ngón tay. Tránh nho nguyên quả, hạt, xúc xích tròn.|G=baby
baby|Thực phẩm nào trẻ nhỏ cần tránh?|Trẻ dưới 1 tuổi tránh mật ong, muối, đường, sữa bò tươi làm đồ uống chính. Trẻ dưới 4 tuổi tránh đồ dễ hóc: hạt nguyên, nho nguyên quả, kẹo cứng, thạch. Hạn chế đồ chiên rán, đồ ăn nhanh, nước ngọt.|-
baby|Bé ăn bao nhiêu là đủ?|Tin vào tín hiệu đói no của bé: quay đi, ngậm miệng, đẩy thìa nghĩa là no. Theo dõi biểu đồ tăng trưởng thay vì đếm số thìa. Bé tăng cân đều là đang ăn đủ.|-
baby|Trẻ béo phì nên ăn thế nào?|Không bắt trẻ nhịn ăn. Giảm nước ngọt, bánh kẹo, đồ chiên; tăng rau, trái cây, đạm nạc; ăn đúng giờ, không ăn trước TV. Cho trẻ vận động ít nhất 60 phút mỗi ngày.|G=baby kcal<350
baby|Bữa sáng cho trẻ đi học|Bữa sáng nên có tinh bột + đạm + rau quả: cháo gà, trứng cuộn rau củ, súp khoai tây, cơm chiên trứng rau củ, bánh mì trứng kèm chuối. Chuẩn bị nhanh trong 15 phút từ tối hôm trước.|G=baby meal=B
baby|Món ăn dặm từ bí đỏ cho bé|Bí đỏ ngọt, mềm, giàu beta-caroten, rất hợp ăn dặm: cháo bí đỏ cà rốt, súp bí đỏ, bí đỏ nghiền với sữa. Bí đỏ hồ lô của Organica nấu nhanh nhừ.|G=baby sku=RAU05
baby|Món ăn dặm từ thịt heo cho bé|Thịt heo nạc vai xay nhuyễn nấu cháo, canh bí đỏ thịt bằm, trứng hấp thịt bằm đều hợp với bé. Nấu chín kỹ, không nêm cho bé dưới 1 tuổi.|G=baby P=heo
baby|Món ăn dặm từ gà cho bé|Ức gà hoặc đùi gà bỏ da, luộc/hầm mềm rồi xé hoặc xay: cháo gà, súp gà rau củ. Gà ít gây dị ứng, dễ tiêu, hợp bé từ 7 tháng.|G=baby P=ga
baby|Trẻ em có nên ăn chay không?|Trẻ ăn chay vẫn lớn tốt nếu đủ đạm (trứng, sữa, đậu phụ, đậu xanh), sắt, kẽm, B12 và canxi. Ăn chay thuần (không trứng sữa) ở trẻ nhỏ cần bác sĩ dinh dưỡng theo dõi.|G=baby D=veg
baby|Bé bị dị ứng trứng thì thay bằng gì?|Thay đạm từ trứng bằng thịt gà, cá, thịt heo nạc, đậu phụ. Khi làm bánh có thể thay 1 quả trứng bằng 1/2 quả chuối dầm. Bạn có thể thêm "trứng" vào mục dị ứng trong Hồ sơ gia đình để AI tự loại món có trứng.|G=baby
baby|Trẻ em uống sữa bao nhiêu mỗi ngày?|Trẻ 1–3 tuổi khoảng 400–500ml sữa/ngày, trẻ 4–8 tuổi khoảng 500–600ml (gồm cả sữa chua, phô mai). Uống quá nhiều sữa làm bé lười ăn và dễ thiếu sắt.|-
baby|Đồ ăn vặt lành mạnh cho trẻ|Thay bánh kẹo bằng trái cây cắt miếng (chuối, xoài, táo), sinh tố không đường, bắp luộc, khoai lang hấp, sữa chua, hạt điều nghiền (trẻ trên 4 tuổi ăn hạt nguyên).|G=baby
baby|Bé ăn dặm kiểu Nhật là gì?|Ăn dặm kiểu Nhật cho bé ăn riêng từng món, giữ vị tự nhiên, độ thô tăng dần theo tháng: cháo rây 10:1 lúc 6 tháng, cháo hạt 7:1 lúc 7–8 tháng, cháo nát 5:1 lúc 9–11 tháng. Không nêm gia vị.|G=baby
baby|Trẻ em cần ăn bao nhiêu rau mỗi ngày?|Trẻ 1–3 tuổi khoảng 1 chén nhỏ rau củ chín/ngày, trẻ 4–8 tuổi khoảng 1,5 chén, cộng thêm 1–1,5 phần trái cây. Mỗi bữa chính nên có một món rau.|G=baby
baby|Bé bị chàm sữa có cần kiêng gì không?|Đa số trẻ bị chàm không cần kiêng ăn. Chỉ kiêng thực phẩm khi đã xác định bé dị ứng (qua bác sĩ). Kiêng sai làm bé thiếu chất. Giữ da ẩm và tắm nước ấm là chính.|-
baby|Trẻ em ăn mì Ý được không?|Được, từ khoảng 9 tháng (nấu mềm, cắt ngắn). Mì Ý có gluten; nếu nhà có người không dung nạp gluten hãy thêm vào mục dị ứng. Mì Ý sốt cà chua thịt bằm là món nhiều bé thích.|G=baby
baby|Bé nhà tôi kén ăn, gợi ý món dễ ăn|Món dễ ăn với trẻ kén: trứng cuộn rau củ, cơm chiên trứng rau củ, súp bí đỏ, mì Ý sốt cà chua, bắp xào. Màu sắc tươi và cắt miếng nhỏ giúp bé hào hứng hơn.|G=baby
baby|Bé 5 tuổi cần ăn bao nhiêu calo?|Trẻ 4–6 tuổi cần khoảng 1.300–1.500 kcal/ngày tùy mức vận động, chia 3 bữa chính và 2 bữa phụ. Mỗi bữa chính khoảng 350–400 kcal.|G=baby
baby|Trẻ em có nên ăn đồ chiên không?|Hạn chế đồ chiên ngập dầu vì nhiều chất béo và khó tiêu; tối đa 1–2 lần/tuần. Thay bằng hấp, luộc, nướng, áp chảo ít dầu.|G=baby
baby|Bé bị nôn trớ nhiều sau khi ăn|Cho bé ăn lượng nhỏ, nhiều bữa, giữ bé thẳng người 20–30 phút sau ăn. Nếu bé nôn vọt, nôn ra dịch xanh/vàng, sụt cân hoặc lừ đừ, cần đi khám ngay.|-
elder|Người già nên ăn gì cho khỏe?|Người cao tuổi nên ăn mềm, dễ tiêu, đủ đạm (cá, trứng, đậu phụ, thịt nạc), nhiều rau và trái cây, uống đủ nước. Ăn nhạt, ít đường, ít mỡ động vật. Chia 4–5 bữa nhỏ nếu ăn kém.|G=elder
elder|Thực đơn cho người lớn tuổi|Thực đơn mẫu cho người lớn tuổi: sáng cháo gà hoặc súp khoai tây; trưa cơm mềm, cá hấp, canh rau; tối đậu phụ sốt nấm, canh bí đỏ. Bạn có thể bảo mình "lên thực đơn cho ông bà 7 ngày".|G=elder
elder|Người già răng yếu nên ăn món gì?|Chọn món mềm, ninh nhừ: cháo, súp, canh, cá hấp, trứng hấp, đậu phụ, thịt băm. Thái nhỏ, nấu kỹ rau củ. Tránh thịt dai, đồ chiên giòn, hạt cứng.|G=elder
elder|Người già bị loãng xương nên ăn gì?|Bổ sung canxi (sữa, sữa chua, đậu phụ, cá nhỏ ăn cả xương, rau xanh đậm), vitamin D (tắm nắng sáng, cá hồi, trứng) và đủ đạm. Hạn chế muối, cà phê, rượu bia vì làm mất canxi.|G=elder
elder|Người già bị táo bón nên ăn gì?|Tăng chất xơ từ rau (rau ngót, mồng tơi, cải), khoai lang, chuối, yến mạch, gạo lứt; uống 1,5–2 lít nước/ngày; vận động nhẹ mỗi ngày.|G=elder
elder|Người già ăn uống kém, chán ăn|Chia nhiều bữa nhỏ, món mềm và có mùi thơm (gừng, hành), đổi món thường xuyên, ăn cùng gia đình. Thêm bữa phụ giàu năng lượng như sữa, chuối, súp bí đỏ hạt điều. Kiểm tra răng miệng và thuốc đang dùng.|G=elder
elder|Người già bị gầy, sụt cân nên ăn gì?|Tăng đạm và năng lượng trong từng bữa: thêm trứng, cá hồi, thịt băm, đậu phụ, dầu ô liu; bữa phụ bằng sữa, bơ, chuối. Sụt cân không rõ lý do cần đi khám.|G=elder
elder|Người già bị mất ngủ nên ăn gì?|Bữa tối nhẹ, ăn trước khi ngủ 2–3 tiếng. Một số thực phẩm có thể giúp dễ ngủ: chuối, yến mạch, sữa ấm, hạt. Tránh trà, cà phê sau 3 giờ chiều.|G=elder D=health
elder|Ông bà bị hay quên, ăn gì tốt cho trí nhớ?|Ăn cá 2 lần/tuần (DHA), rau xanh đậm, quả mọng, hạt, dầu ô liu, trứng. Mô hình ăn kiểu Địa Trung Hải được chứng minh tốt cho trí não người cao tuổi.|G=elder
elder|Người già bị đau khớp nên ăn gì?|Ăn cá béo (cá hồi), dầu ô liu, rau xanh, trái cây nhiều màu; giữ cân nặng hợp lý để giảm tải khớp. Hạn chế đồ chiên, đường, thịt đỏ nhiều.|G=elder
elder|Người già nên ăn bao nhiêu bữa một ngày?|Nên ăn 3 bữa chính và 1–2 bữa phụ nhỏ, đúng giờ. Bữa tối không quá muộn và không quá no.|G=elder
elder|Người già có nên ăn trứng không?|Có. Người khỏe có thể ăn 1 quả trứng/ngày; người có mỡ máu cao nên ăn 3–4 quả/tuần. Trứng hấp, luộc, trứng cuộn rau củ dễ ăn và giàu đạm.|G=elder P=trung
elder|Người già nên uống bao nhiêu nước?|Khoảng 1,5–2 lít/ngày (trừ khi bác sĩ dặn hạn chế nước do bệnh tim, thận). Người già ít thấy khát nên cần chia nước uống đều trong ngày, canh và súp cũng tính vào.|-
elder|Người già bị thiếu máu nên ăn gì?|Bổ sung sắt từ thịt bò, thịt heo nạc, trứng, rau ngót, cải; ăn kèm trái cây giàu vitamin C. Thiếu máu ở người già cần khám để tìm nguyên nhân.|G=elder
elder|Người già bị đau dạ dày nên ăn gì?|Ăn chín, mềm, ấm, chia nhỏ bữa: cháo, súp, khoai lang, chuối, cá hấp, trứng hấp. Tránh đồ chua cay, rượu bia, ăn quá no và ăn khuya.|G=elder
elder|Món canh cho người già|Canh mềm dễ ăn: canh bí đỏ thịt bằm, rau ngót thịt bằm, canh đậu phụ cà chua, canh chua cá basa (nêm nhạt). Canh giúp bổ sung nước và chất xơ.|G=elder meal=D
elder|Người già ăn chay được không?|Được, nhưng cần đủ đạm (đậu phụ, đậu xanh, trứng, sữa), vitamin B12, sắt và canxi. Người cao tuổi ăn chay lâu dài nên kiểm tra máu định kỳ.|G=elder D=veg
elder|Ông bà bị tiểu đường nên ăn gì?|Ăn đủ bữa, không bỏ bữa; tinh bột chọn gạo lứt, yến mạch, khoai lang với lượng vừa; nhiều rau; đạm từ cá, gà, đậu phụ. Hạn chế đồ ngọt, nước ép, cháo nhừ vì làm đường huyết tăng nhanh.|G=elder D=health
elder|Ông bà bị huyết áp cao nên ăn gì?|Ăn nhạt (dưới 5g muối/ngày, bớt nước mắm, nước chấm), nhiều rau xanh, trái cây giàu kali (chuối, bơ), cá; hạn chế đồ kho mặn, dưa muối, đồ chế biến sẵn.|G=elder D=health
elder|Người già nên tránh ăn gì?|Hạn chế đồ mặn, đồ ngọt, mỡ động vật, đồ chiên rán, nội tạng, rượu bia; tránh đồ cứng, dai, đồ sống tái (gỏi, trứng lòng đào) vì sức đề kháng kém.|G=elder
elder|Người già ăn sáng gì tốt?|Bữa sáng ấm, mềm: cháo gà, súp khoai tây, cháo bí đỏ cà rốt, trứng hấp, yến mạch nấu sữa hạt. Kèm một ít trái cây.|G=elder meal=B
elder|Người già bị gout nên ăn gì?|Hạn chế nội tạng, thịt đỏ, hải sản (tôm, cua), rượu bia, nước ngọt nhiều fructose. Ưu tiên rau xanh, trứng, sữa ít béo, đậu phụ lượng vừa, uống nhiều nước.|G=elder noP=bo noP=tom
elder|Người già bị suy thận ăn gì?|Chế độ ăn cho người suy thận phải theo bác sĩ (giới hạn đạm, muối, kali, phốt pho tùy giai đoạn). Mình chỉ gợi ý chung: ăn nhạt, chọn đạm chất lượng cao lượng vừa. Hãy hỏi bác sĩ điều trị trước khi đổi chế độ ăn.|-
elder|Người già bị mỡ máu cao nên ăn gì?|Tăng chất xơ (yến mạch, gạo lứt, rau), cá béo 2 lần/tuần, dầu ô liu thay mỡ; hạn chế mỡ động vật, da gà, nội tạng, đồ chiên, bánh ngọt.|G=elder D=health
elder|Người già đi lại yếu, mất cơ nên ăn gì?|Cần đủ đạm, khoảng 1–1,2g/kg cân nặng/ngày, chia đều các bữa (cá, trứng, thịt nạc, đậu phụ, sữa), kết hợp tập vận động nhẹ. Đạm giúp giữ khối cơ.|G=elder
elder|Người già có nên uống sữa không?|Nên, 1–2 ly sữa ít béo hoặc sữa chua mỗi ngày để bổ sung canxi và đạm. Người không dung nạp lactose có thể dùng sữa chua, sữa hạt bổ sung canxi.|-
elder|Nấu ăn cho người già cần lưu ý gì?|Nấu mềm, thái nhỏ, nêm nhạt, ít dầu; ưu tiên hấp, luộc, hầm, nấu canh. Món ăn nên ấm, có màu sắc và mùi thơm để kích thích vị giác.|G=elder
elder|Người già ăn tối lúc mấy giờ?|Nên ăn tối khoảng 18–19 giờ, cách giờ ngủ ít nhất 2–3 tiếng, bữa tối nhẹ, dễ tiêu.|G=elder meal=D
elder|Người già bị nghẹn, khó nuốt nên ăn gì?|Chọn đồ mềm, sệt đồng nhất (cháo, súp xay, trứng hấp), ăn chậm, ngồi thẳng. Nếu hay sặc khi uống nước cần khám để được hướng dẫn độ đặc phù hợp.|G=elder
elder|Người già bị gan nhiễm mỡ nên ăn gì?|Giảm đường, tinh bột trắng, đồ chiên, rượu bia; tăng rau, cá, đậu, ngũ cốc nguyên hạt; giảm cân từ từ nếu thừa cân.|G=elder D=health
elder|Người già ăn cá gì tốt?|Cá hồi, cá basa, cá thu nhỏ đều tốt: đạm dễ tiêu, giàu omega-3. Hấp hoặc kho nhạt, gỡ kỹ xương.|G=elder P=ca
elder|Người già bị cảm cúm nên ăn gì?|Ăn cháo gà gừng, súp rau củ nóng, uống nhiều nước ấm, trái cây giàu vitamin C. Người già sốt cao, khó thở cần đi khám sớm.|G=elder
elder|Người già bị tim mạch nên ăn gì?|Ăn nhạt, nhiều rau quả, ngũ cốc nguyên hạt, cá, dầu ô liu, các loại hạt; hạn chế mỡ động vật, đồ chiên, đồ chế biến sẵn, rượu bia.|G=elder D=health
elder|Người già có nên ăn khoai lang không?|Nên. Khoai lang mềm, nhiều chất xơ, giúp chống táo bón. Người tiểu đường ăn lượng vừa và thay cho cơm, không ăn thêm.|G=elder sku=RAU07
elder|Bổ sung đạm cho người già ăn ít|Thêm đạm "ẩn" vào món: trứng vào cháo, đậu phụ vào canh, thịt băm vào súp, sữa vào yến mạch. Mỗi bữa nên có một món đạm mềm.|G=elder
elder|Người già bị tiêu chảy nên ăn gì?|Ăn cháo trắng, cháo cà rốt, chuối, khoai tây luộc; uống oresol bù nước. Người già dễ mất nước, nếu tiêu chảy quá 2 ngày hoặc lừ đừ cần đi khám.|G=elder
elder|Người già có ăn được mì không?|Được, chọn mì nguyên cám, nấu mềm, nhiều rau, ít dầu, nêm nhạt. Tránh mì ăn liền vì nhiều muối.|G=elder
pregnant|Bà bầu nên ăn gì?|Bà bầu nên ăn đa dạng: đạm (thịt nạc, cá, trứng chín kỹ, đậu), rau xanh giàu folate, trái cây, ngũ cốc nguyên hạt, sữa. Uống đủ nước và bổ sung sắt, axit folic theo chỉ định bác sĩ.|G=pregnant
pregnant|Thực đơn cho bà bầu 3 tháng đầu|3 tháng đầu cần folate, vitamin B6, chưa cần ăn nhiều hơn. Chia nhỏ bữa để giảm nghén: cháo gà, súp, bánh mì, trái cây. Uống axit folic mỗi ngày.|G=pregnant
pregnant|Bà bầu 3 tháng giữa nên ăn gì?|Tam cá nguyệt 2 cần thêm khoảng 300 kcal/ngày, tăng canxi, sắt, đạm: cá 2–3 bữa/tuần, thịt bò, trứng, sữa, rau xanh đậm.|G=pregnant
pregnant|Bà bầu 3 tháng cuối nên ăn gì?|3 tháng cuối cần thêm khoảng 450 kcal/ngày, nhiều đạm, sắt, canxi, DHA. Chia nhỏ bữa vì dạ dày bị chèn ép, hạn chế đồ mặn để tránh phù.|G=pregnant
pregnant|Bà bầu bị nghén nên ăn gì?|Ăn ít một, nhiều bữa; ăn bánh khô trước khi rời giường; chọn món nguội, ít mùi; uống nước gừng ấm. Nếu nôn nhiều không ăn uống được cần đi khám.|G=pregnant
pregnant|Bà bầu không nên ăn gì?|Tránh đồ sống/tái (gỏi cá, sushi, trứng lòng đào, thịt tái), sữa chưa tiệt trùng, cá nhiều thủy ngân (cá kiếm, cá thu vua), rượu bia; hạn chế cà phê dưới 200mg caffeine/ngày (khoảng 1–2 ly).|G=pregnant
pregnant|Bà bầu ăn gì để con thông minh?|DHA từ cá (cá hồi, cá basa 2–3 bữa/tuần), choline từ trứng, sắt, iốt (muối iốt, hải sản chín), folate từ rau xanh. Ăn đa dạng quan trọng hơn một món "thần kỳ".|G=pregnant
pregnant|Bà bầu ăn gì để con tăng cân?|Thai nhỏ thường cần mẹ tăng đạm và năng lượng: thêm trứng, cá, thịt nạc, sữa, đậu, bữa phụ bằng sữa, trái cây, hạt. Hãy theo dõi cân nặng thai qua siêu âm với bác sĩ.|G=pregnant
pregnant|Bà bầu ăn gì để không tăng cân nhiều?|Giữ đủ chất nhưng giảm đường, nước ngọt, đồ chiên; tăng rau, đạm nạc, chọn tinh bột nguyên hạt. Tổng tăng cân cả thai kỳ thường 11–16kg với người cân nặng bình thường.|G=pregnant kcal<400
pregnant|Bà bầu bị tiểu đường thai kỳ nên ăn gì?|Chia 3 bữa chính, 2–3 bữa phụ; tinh bột chọn gạo lứt, yến mạch, khoai lang lượng vừa; mỗi bữa có rau và đạm; tránh nước ngọt, bánh kẹo, trái cây quá ngọt. Theo dõi đường huyết theo hướng dẫn bác sĩ.|G=pregnant D=health
pregnant|Bà bầu bị táo bón nên ăn gì?|Uống 2 lít nước/ngày, ăn nhiều rau (rau ngót nấu chín, mồng tơi), khoai lang, chuối, yến mạch, đi bộ nhẹ. Viên sắt có thể gây táo bón, hãy hỏi bác sĩ nếu kéo dài.|G=pregnant
pregnant|Bà bầu bị thiếu máu nên ăn gì?|Ăn thịt bò, thịt heo nạc, trứng, cá, rau xanh đậm, kèm trái cây giàu vitamin C; uống viên sắt theo chỉ định, không uống cùng sữa hay trà.|G=pregnant
pregnant|Bà bầu có được ăn rau ngót không?|Rau ngót nấu chín ăn bình thường được. Chỉ tránh ăn hoặc uống nước rau ngót sống, lượng nhiều, nhất là 3 tháng đầu.|G=pregnant sku=RAU21
pregnant|Bà bầu ăn cá hồi được không?|Được và nên ăn: cá hồi giàu DHA, ít thủy ngân. Ăn 2–3 bữa cá/tuần, nấu chín hoàn toàn, không ăn sashimi khi mang thai.|G=pregnant sku=TH03
pregnant|Bà bầu ăn tôm được không?|Được nếu không dị ứng, tôm nấu chín kỹ là nguồn đạm, canxi tốt. Tránh tôm sống, gỏi tôm.|G=pregnant P=tom
pregnant|Bà bầu ăn trứng mỗi ngày được không?|Được, 1 quả trứng chín kỹ/ngày là nguồn đạm và choline tốt. Tránh trứng lòng đào, trứng sống trong sốt mayonnaise tự làm.|G=pregnant P=trung
pregnant|Bà bầu có nên ăn chay không?|Mẹ bầu ăn chay cần đủ đạm (đậu phụ, đậu xanh, trứng, sữa), sắt, B12, canxi, DHA (có thể từ tảo). Nên được bác sĩ tư vấn bổ sung vi chất.|G=pregnant D=veg
pregnant|Bà bầu ăn bao nhiêu bữa một ngày?|Nên ăn 3 bữa chính và 2–3 bữa phụ nhỏ, nhất là khi nghén hoặc 3 tháng cuối. Bữa phụ: sữa, sữa chua, trái cây, bánh mì nguyên cám, hạt.|G=pregnant
pregnant|Bà bầu bị phù chân nên ăn gì?|Ăn nhạt, bớt đồ kho mặn, đồ chế biến sẵn; tăng rau quả giàu kali (chuối, bơ, rau xanh); uống đủ nước, kê cao chân khi nghỉ. Phù đột ngột kèm đau đầu, nhìn mờ cần đi khám ngay.|G=pregnant
pregnant|Bà bầu bị ợ nóng, trào ngược nên ăn gì?|Ăn ít một, chậm, không nằm ngay sau ăn; tránh đồ cay, chua, nhiều dầu mỡ, cà phê. Bữa tối sớm và nhẹ.|G=pregnant
pregnant|Bà bầu ăn gì bổ sung canxi?|Sữa, sữa chua, phô mai tiệt trùng, đậu phụ, cá nhỏ ăn cả xương, rau xanh đậm. Nhu cầu khoảng 1.000–1.200mg/ngày; bổ sung viên canxi theo bác sĩ.|G=pregnant
pregnant|Bà bầu ăn xoài được không?|Được, xoài chín giàu vitamin A, C. Ăn lượng vừa (khoảng 1 quả nhỏ/ngày), nhất là nếu có tiểu đường thai kỳ.|G=pregnant sku=TR04
pregnant|Bà bầu uống nước gì tốt?|Nước lọc là chính, kèm sữa, nước gừng ấm khi nghén, nước ép tự làm lượng vừa. Tránh rượu bia, hạn chế trà đặc, cà phê và nước ngọt có ga.|-
pregnant|Bà bầu ăn mật ong được không?|Được. Mật ong đã tiệt trùng an toàn cho mẹ bầu; nguy cơ botulinum chỉ đáng lo với trẻ dưới 1 tuổi. Ăn lượng vừa vì nhiều đường.|G=pregnant
pregnant|Mẹ sau sinh cho con bú nên ăn gì?|Mẹ cho con bú cần thêm khoảng 500 kcal/ngày, uống nhiều nước, ăn đủ đạm (thịt, cá, trứng), rau xanh (rau ngót, mồng tơi), ngũ cốc. Hạn chế cà phê, tránh rượu.|G=pregnant
pregnant|Mẹ sau sinh ăn gì để nhiều sữa?|Uống đủ 2–3 lít nước/ngày (canh, sữa), ăn đủ bữa, cho bé bú thường xuyên. Các món canh rau ngót, mồng tơi, gà hầm, cháo gà, đu đủ hầm hay được dùng.|G=pregnant
pregnant|Bà bầu có ăn được thịt bò không?|Được, thịt bò giàu sắt, kẽm, đạm, rất tốt cho mẹ bầu thiếu máu. Phải nấu chín kỹ, không ăn bò tái.|G=pregnant P=bo
pregnant|Bà bầu ăn sáng gì?|Cháo gà, sinh tố xoài chuối hạt chia, trứng luộc với khoai lang, yến mạch nấu sữa kèm trái cây. Bữa sáng giúp giảm nghén và ổn định đường huyết.|G=pregnant meal=B
pregnant|Bà bầu bị mất ngủ nên ăn gì?|Ăn tối nhẹ, sớm; uống một ly sữa ấm trước ngủ; tránh trà, cà phê, sô cô la buổi chiều. Nằm nghiêng trái và kê gối hỗ trợ.|G=pregnant
pregnant|Bà bầu ăn bao nhiêu cá mỗi tuần là đủ?|Khoảng 2–3 bữa (225–340g) cá ít thủy ngân mỗi tuần, như cá hồi, cá basa, cá rô phi. Tránh cá kiếm, cá mập, cá thu vua.|G=pregnant P=ca
pregnant|Bà bầu ăn khoai lang được không?|Được, khoai lang giàu chất xơ, vitamin A, giúp giảm táo bón. Mẹ bị tiểu đường thai kỳ ăn lượng vừa thay cơm.|G=pregnant sku=RAU07
pregnant|Bà bầu ăn đồ chua được không?|Ăn chua lượng vừa giúp giảm nghén (chanh, cà chua). Tránh dưa muối, đồ chua nhiều muối và trái cây xanh có thể gây đau dạ dày.|G=pregnant
pregnant|Bà bầu ăn gì tốt cho da?|Rau quả nhiều màu (cà rốt, bí đỏ, cà chua, ớt chuông), cá béo, hạt, uống đủ nước. Rạn da chủ yếu do di truyền và tăng cân nhanh, giữ tăng cân đều sẽ giúp ích.|G=pregnant
pregnant|Bà bầu ăn đu đủ được không?|Đu đủ chín ăn được, tốt cho tiêu hóa. Tránh đu đủ xanh, sống vì chứa nhựa (papain) có thể gây co bóp tử cung.|G=pregnant
pregnant|Bà bầu ăn hải sản được không?|Được nếu nấu chín kỹ và không dị ứng: tôm, cá, nghêu chín là nguồn đạm, iốt, kẽm tốt. Tránh hải sản sống, gỏi, hàu sống.|G=pregnant
pregnant|Bà bầu bị huyết áp cao nên ăn gì?|Ăn nhạt vừa phải, nhiều rau quả, đạm nạc, sữa ít béo, đủ canxi. Tiền sản giật là cấp cứu: đau đầu, nhìn mờ, phù nhiều cần đi viện ngay.|G=pregnant D=health
pregnant|Bà bầu tăng bao nhiêu cân là hợp lý?|Người cân nặng bình thường tăng khoảng 11–16kg cả thai kỳ; 3 tháng đầu 1–2kg, sau đó khoảng 0,4–0,5kg/tuần. Người thừa cân nên tăng ít hơn theo bác sĩ.|G=pregnant
pregnant|Bà bầu ăn mì gói được không?|Thỉnh thoảng được nhưng không nên thường xuyên vì nhiều muối, ít dinh dưỡng. Nếu ăn, thêm trứng, rau và bỏ bớt gói gia vị.|G=pregnant
pregnant|Thực phẩm giàu axit folic cho bà bầu|Rau lá xanh đậm (cải, rau ngót, bông cải xanh), đậu xanh, bơ, trứng, cam. Vẫn nên uống viên axit folic 400mcg mỗi ngày từ trước khi mang thai đến hết 3 tháng đầu.|G=pregnant
pregnant|Bà bầu có nên uống sữa bầu không?|Không bắt buộc. Nếu ăn uống đa dạng thì sữa tươi tiệt trùng ít đường hoặc sữa chua là đủ. Sữa bầu hữu ích khi mẹ ăn kém, nghén nhiều.|-
diet|Ăn gì để giảm cân?|Giảm cân bền vững: thâm hụt khoảng 300–500 kcal/ngày, mỗi bữa nửa đĩa rau, 1/4 đạm nạc (ức gà, cá, đậu phụ, trứng), 1/4 tinh bột nguyên hạt. Uống đủ nước, ngủ đủ, vận động 150 phút/tuần.|D=weightloss
diet|Thực đơn giảm cân 7 ngày|Thực đơn giảm cân nên đủ 3 bữa, mỗi món dưới 400 kcal, nửa đĩa rau, đạm nạc (ức gà, cá, trứng, đậu phụ) và tinh bột nguyên hạt lượng vừa; xoay vòng món để không ngán.|D=weightloss kcal<400
diet|Thực đơn eat clean cho người mới|Eat clean: ăn thực phẩm ít chế biến, nấu hấp/luộc/áp chảo, ít đường muối. Ví dụ: sáng yến mạch chuối, trưa salad ức gà bơ, tối cá basa hấp với rau.|D=eatclean
diet|Bữa sáng giảm cân ăn gì?|Bữa sáng giàu đạm và xơ giúp no lâu: khoai lang hấp + trứng luộc, yến mạch chuối hạt chia, bắp luộc + sữa hạnh nhân. Không nên bỏ bữa sáng.|D=weightloss meal=B
diet|Bữa tối giảm cân ăn gì?|Bữa tối nhẹ, nhiều rau và đạm nạc: cá basa hấp, cải ngọt xào nấm, salad đậu phụ dưa leo. Ăn trước 19 giờ, giảm tinh bột buổi tối.|D=weightloss meal=D
diet|Giảm cân có cần nhịn tinh bột không?|Không cần nhịn hẳn. Chọn tinh bột chậm (gạo lứt, yến mạch, khoai lang) với lượng vừa phải, khoảng nửa đến 1 chén mỗi bữa. Cắt hẳn tinh bột dễ mệt và dễ ăn bù.|D=weightloss
diet|Món nào ít calo?|Các món ít calo trong thư viện: rau muống xào tỏi, cải thìa xào tỏi (90 kcal), cải ngọt xào nấm (120 kcal), canh đậu phụ cà chua (130 kcal), canh mồng tơi (140 kcal).|kcal<200
diet|Ăn kiêng low carb nên ăn gì?|Low carb: giảm cơm, bánh mì, đường; tăng rau ít tinh bột (cải, bông cải, dưa leo, xà lách), đạm (gà, cá, trứng, đậu phụ), chất béo tốt (bơ, dầu ô liu, hạt). Người tiểu đường đang dùng thuốc cần hỏi bác sĩ.|D=weightloss kcal<400
diet|Chế độ keto là gì?|Keto giảm tinh bột rất thấp (dưới 50g/ngày), tăng chất béo. Có thể giảm cân nhanh nhưng khó duy trì, dễ táo bón, không hợp người bệnh thận, bà bầu. Chế độ giảm tinh bột vừa phải bền vững hơn.|D=weightloss
diet|Nhịn ăn gián đoạn 16:8 nên ăn gì?|Trong 8 tiếng được ăn, vẫn cần bữa đủ chất: nhiều rau, đạm nạc, tinh bột nguyên hạt, không ăn bù đồ ngọt. Không phù hợp với bà bầu, người tiểu đường dùng thuốc, người có tiền sử rối loạn ăn uống.|D=weightloss
diet|Ăn gì để tăng cơ giảm mỡ?|Ăn đủ đạm khoảng 1,6g/kg cân nặng/ngày (ức gà, cá, trứng, thịt bò nạc, đậu phụ), tập kháng lực 3 buổi/tuần, ăn tinh bột quanh giờ tập, ngủ đủ 7–8 tiếng.|D=eatclean
diet|Ăn gì trước khi tập gym?|Trước tập 1–2 tiếng: tinh bột dễ tiêu + chút đạm như chuối với sữa chua, yến mạch, khoai lang. Tránh đồ nhiều dầu mỡ, nhiều chất xơ ngay trước tập.|D=eatclean
diet|Ăn gì sau khi tập gym?|Sau tập 1–2 tiếng: đạm + tinh bột để phục hồi, ví dụ cơm gạo lứt với ức gà, cá hồi với khoai lang, sinh tố chuối sữa.|D=eatclean
diet|Giảm cân sau sinh ăn gì?|Mẹ cho con bú không nên giảm quá 0,5kg/tuần và không ăn dưới 1.800 kcal/ngày. Ăn đủ đạm, rau, uống nhiều nước, giảm đồ ngọt, chiên rán.|D=weightloss G=pregnant
diet|Ăn kiêng mà vẫn đói thì làm sao?|Tăng rau và đạm (giúp no lâu), uống nước trước bữa ăn, ăn chậm, chọn tinh bột nhiều xơ. Bữa phụ: dưa leo, trứng luộc, sữa chua không đường, một nắm nhỏ hạt.|D=weightloss
diet|Giảm cân có được ăn trái cây không?|Được, 2–3 phần/ngày, ưu tiên ăn cả quả thay vì nước ép. Táo, chuối nhỏ, dưa leo tốt; xoài, sầu riêng ăn ít vì nhiều đường.|D=weightloss
diet|Ăn kiêng có được ăn thịt heo không?|Được, chọn phần nạc (nạc vai, thăn), bỏ mỡ, luộc/hấp/kho nhạt. 100g thịt heo nạc khoảng 140–150 kcal.|D=weightloss P=heo
diet|Một ngày cần ăn bao nhiêu calo để giảm cân?|Tùy người: phụ nữ thường 1.400–1.600 kcal, nam 1.700–2.000 kcal/ngày khi giảm cân. Không nên dưới 1.200 kcal nếu không có bác sĩ theo dõi.|D=weightloss
diet|Ăn kiêng có được ăn mì không?|Được với lượng vừa, ưu tiên mì nguyên cám, mì soba kiều mạch, nhiều rau và đạm nạc, ít dầu.|D=weightloss
diet|Giảm mỡ bụng ăn gì?|Không có món ăn giảm mỡ bụng riêng. Giảm tổng calo, cắt nước ngọt, rượu bia, đồ chiên; ăn nhiều rau, đạm nạc; ngủ đủ, tập cardio kết hợp tập sức mạnh.|D=weightloss
diet|Salad giảm cân|Salad ức gà bơ (340 kcal) và salad đậu phụ dưa leo (220 kcal) là hai lựa chọn no lâu. Dùng sốt dầu ô liu chanh thay sốt mayonnaise.|D=weightloss
diet|Ăn kiêng có được ăn cơm không?|Được, khoảng nửa đến 1 chén mỗi bữa, nên đổi sang gạo lứt để no lâu và ổn định đường huyết hơn.|D=weightloss
diet|Uống gì để giảm cân?|Nước lọc, trà không đường, nước chanh không đường. Bỏ nước ngọt, trà sữa, nước ép đóng chai. Không có loại nước nào tự làm giảm mỡ.|-
diet|Giảm cân bao nhiêu kg một tháng là an toàn?|An toàn khoảng 2–4kg/tháng (0,5–1kg/tuần). Giảm nhanh hơn dễ mất cơ, rụng tóc và tăng cân trở lại.|D=weightloss
diet|Đồ ăn vặt khi ăn kiêng|Dưa leo, cà rốt cắt que, bắp luộc, trứng luộc, sữa chua không đường, táo, một nắm nhỏ hạt điều (khoảng 15g).|D=weightloss
diet|Ăn kiêng có ăn trứng được không?|Được, trứng ít calo (khoảng 70 kcal/quả), nhiều đạm, giúp no lâu. Luộc hoặc hấp thay vì chiên.|D=weightloss P=trung
diet|Bị chững cân khi giảm cân phải làm sao?|Ghi lại khẩu phần thật, điều chỉnh calo theo cân nặng mới, tăng đạm, thay đổi bài tập, ngủ đủ, kiên nhẫn 2–3 tuần vì nước trong cơ thể dao động.|D=weightloss
diet|Ăn gì để tăng cân cho người gầy?|Tăng 300–500 kcal/ngày: thêm bữa phụ (sữa, chuối, bơ, hạt), thêm dầu ô liu vào món, món giàu đạm như thịt bò, cá hồi, trứng, tập tạ để tăng cơ.|kcal>350
diet|Chế độ ăn Địa Trung Hải là gì?|Ăn nhiều rau quả, ngũ cốc nguyên hạt, đậu, hạt, dầu ô liu, cá; ít thịt đỏ và đồ ngọt. Đây là chế độ tốt cho tim mạch và dễ duy trì lâu dài.|D=eatclean
diet|Ăn kiêng không đường|Bỏ đường thêm vào (nước ngọt, bánh kẹo, trà sữa), đọc nhãn sản phẩm. Vẫn ăn trái cây cả quả. Dùng gia vị như quế, gừng để món ăn đậm vị hơn.|D=health
diet|Ăn kiêng ít muối|Dưới 5g muối/ngày (khoảng 1 thìa cà phê), gồm cả nước mắm, nước tương, hạt nêm. Dùng chanh, tỏi, gừng, rau thơm để tăng vị.|D=health
diet|Detox nước ép có giảm cân không?|Detox nước ép chỉ làm mất nước, không đốt mỡ, dễ đói và mất cơ. Gan và thận đã tự thải độc. Ăn đủ rau quả cả xơ hiệu quả hơn.|D=weightloss
diet|Giảm cân cho người bận rộn|Chuẩn bị sẵn đạm nạc (luộc gà, trứng) và rau rửa sẵn đầu tuần, chọn món dưới 20 phút như khoai lang trứng luộc, salad ức gà. Mình có thể lên thực đơn "giảm cân, món nhanh".|D=weightloss time<=20
diet|Cơm gạo lứt có giảm cân không?|Gạo lứt nhiều chất xơ, no lâu, đường huyết tăng chậm hơn gạo trắng, nên hỗ trợ giảm cân khi ăn lượng vừa. Calo tương đương gạo trắng.|D=weightloss sku=KH01
diet|Ăn kiêng có được ăn chuối không?|Được, 1 quả chuối vừa khoảng 100 kcal, nhiều kali, ăn trước tập rất tốt. Không nên ăn quá 1–2 quả/ngày khi giảm cân.|D=weightloss sku=TR01
diet|Ăn bơ có béo không?|Bơ nhiều calo (khoảng 160 kcal/100g) nhưng là chất béo tốt, giúp no lâu. Ăn 1/4 đến 1/2 quả mỗi lần là hợp lý khi giảm cân.|D=weightloss sku=TR02
diet|Thực đơn giảm cân cho cả nhà|Có thể nấu chung: cả nhà ăn cùng món nhiều rau, đạm nạc; người giảm cân giảm phần cơm, tăng phần rau, không cần nấu riêng.|D=weightloss
diet|Ăn eat clean có đắt không?|Không nhất thiết. Ưu tiên rau theo mùa, trứng, đậu phụ, ức gà, gạo lứt. Mình luôn gợi ý món trong ngân sách bạn đã đặt ở Hồ sơ gia đình.|D=eatclean
diet|Ăn kiêng có được ăn tối muộn không?|Nên ăn tối trước 19–20 giờ. Nếu tối đói, chọn món nhẹ như sữa chua không đường, dưa leo, trứng luộc.|D=weightloss meal=D
veg|Ăn chay có đủ chất không?|Ăn chay vẫn đủ chất nếu đa dạng: đạm từ đậu phụ, đậu xanh, trứng, sữa, hạt; sắt từ rau xanh đậm, đậu; B12 cần bổ sung hoặc dùng thực phẩm tăng cường, nhất là ăn chay thuần.|D=veg
veg|Thực đơn ăn chay 7 ngày|Thực đơn chay cả tuần nên xoay vòng nguồn đạm: đậu phụ, nấm, đậu xanh, trứng (nếu ăn chay có trứng), kèm rau xanh đậm và ngũ cốc nguyên hạt mỗi ngày.|D=veg
veg|Ăn chay bổ sung đạm từ đâu?|Đậu phụ (khoảng 8g đạm/100g), đậu xanh, đậu các loại, nấm, hạt chia, hạt điều, yến mạch, trứng và sữa (nếu ăn chay có trứng sữa). Kết hợp đậu với ngũ cốc để đủ axit amin.|D=veg
veg|Ăn chay có bị thiếu máu không?|Có nguy cơ nếu ăn không đa dạng. Bổ sung sắt từ đậu, rau xanh đậm, hạt, kèm vitamin C (cà chua, ớt chuông, chanh) để hấp thu tốt; không uống trà ngay sau bữa.|D=veg
veg|Ăn chay có cần bổ sung vitamin B12 không?|Có, B12 hầu như chỉ có trong thực phẩm động vật. Người ăn chay thuần nên uống viên B12 hoặc dùng sữa hạt, ngũ cốc tăng cường B12.|-
veg|Món chay dễ nấu|Món chay nhanh: cải ngọt xào nấm (15 phút), canh đậu phụ cà chua, đậu phụ sốt nấm, rau muống xào tỏi, mì Ý rau củ dầu ô liu.|D=veg time<=25
veg|Ăn chay giảm cân được không?|Được nếu chọn đúng: nhiều rau, đậu phụ, nấm; hạn chế đồ chay chiên, đồ chay chế biến sẵn (chả chay, giò chay) vì nhiều dầu và muối.|D=veg kcal<350
veg|Ăn chay mùng 1 rằm nấu gì?|Thực đơn chay ngày rằm: canh đậu phụ cà chua, đậu phụ sốt nấm, cải ngọt xào nấm, súp bí đỏ hạt điều, cơm gạo lứt. Nấu nhanh, đủ đạm.|D=veg
veg|Ăn chay có được ăn trứng không?|Tùy kiểu chay: chay có trứng sữa (lacto-ovo) thì được; chay thuần (vegan) và chay theo đạo Phật thường không ăn trứng. Hãy nói "chay không trứng" để mình lọc món.|D=veg
veg|Ăn chay thuần vegan ăn gì?|Vegan: đậu phụ, đậu xanh, nấm, rau củ, ngũ cốc nguyên hạt, hạt, sữa hạt. Mình sẽ loại món có trứng nếu bạn gõ "ăn chay không trứng".|D=veg noA=trứng
veg|Ăn chay cho trẻ em|Trẻ ăn chay cần đủ năng lượng và đạm: đậu phụ, trứng, sữa, đậu xanh nghiền, thêm dầu vào món. Bổ sung B12, sắt, kẽm theo tư vấn bác sĩ.|D=veg G=baby
veg|Ăn chay cho bà bầu|Mẹ bầu ăn chay cần đủ đạm, sắt, canxi, B12, DHA (từ tảo). Mỗi bữa có đậu phụ/đậu/trứng/sữa và rau xanh đậm. Nên khám dinh dưỡng thai kỳ.|D=veg G=pregnant
veg|Đồ chay chế biến sẵn có tốt không?|Chả chay, giò chay, xúc xích chay thường nhiều muối, dầu, chất tạo vị. Nên ăn ít, ưu tiên đậu phụ, nấm, rau tươi tự nấu.|D=veg
veg|Ăn chay bị đầy bụng|Đậu và rau nhiều xơ dễ gây đầy hơi khi mới chuyển sang ăn chay. Tăng dần lượng xơ, ngâm đậu kỹ, nấu chín mềm, dùng gừng.|D=veg
veg|Nấm có thay thế được thịt không?|Nấm có vị đậm (umami) và kết cấu dai như thịt nhưng ít đạm (khoảng 3g/100g). Kết hợp nấm với đậu phụ để vừa ngon vừa đủ đạm, như món đậu phụ sốt nấm.|D=veg sku=RAU09
veg|Đậu phụ nấu món gì ngon?|Đậu phụ sốt cà, đậu phụ sốt nấm, canh đậu phụ cà chua, salad đậu phụ dưa leo, cơm gạo lứt đậu phụ sốt cà. Đậu phụ hữu cơ Organica làm từ đậu nành không biến đổi gen.|P=dau
veg|Ăn chay có tốt cho sức khỏe không?|Ăn chay đa dạng giúp giảm nguy cơ tim mạch, tiểu đường type 2, nhờ nhiều xơ, ít mỡ bão hòa. Cần chú ý B12, sắt, kẽm, omega-3, canxi.|D=veg
veg|Ăn chay buổi sáng ăn gì?|Yến mạch chuối mật ong, sinh tố xoài chuối hạt chia, bắp luộc với sữa hạnh nhân, súp khoai tây, cháo bí đỏ cà rốt.|D=veg meal=B
veg|Món chay cho người già|Món chay mềm dễ tiêu: súp bí đỏ hạt điều, đậu phụ sốt nấm, cháo bí đỏ cà rốt, canh đậu phụ cà chua.|D=veg G=elder
veg|Ăn chay có được dùng nước mắm không?|Nước mắm làm từ cá nên không chay. Dùng nước tương hữu cơ, nước tương nấm hoặc muối thay thế.|D=veg
veg|Ăn chay bị dị ứng đậu nành thì ăn gì?|Thay đậu phụ bằng đậu xanh, nấm, trứng, hạt, yến mạch. Thêm "đậu nành" vào mục dị ứng trong Hồ sơ gia đình để mình tự loại món có đậu nành.|D=veg noA=đậu_nành
veg|Ăn chay tăng cơ được không?|Được: ăn đủ đạm 1,6g/kg từ đậu phụ, đậu, trứng, sữa, hạt; ăn đủ năng lượng; tập kháng lực đều đặn.|D=veg
veg|Bữa trưa chay mang đi làm|Cơm gạo lứt đậu phụ sốt cà, soba rau củ, mì Ý rau củ dầu ô liu, salad đậu phụ dưa leo: nấu tối hôm trước, để hộp kín trong tủ lạnh.|D=veg meal=L
veg|Ăn chay có được ăn tỏi hành không?|Ăn chay theo đạo Phật thường kiêng ngũ vị tân (hành, tỏi, hẹ, kiệu, nén). Ăn chay vì sức khỏe thì vẫn dùng được.|D=veg
veg|Ăn chay có được ăn mật ong không?|Chay có trứng sữa thường dùng được; chay thuần (vegan) không dùng mật ong vì là sản phẩm từ ong.|D=veg
veg|Canh chay ngon|Canh đậu phụ cà chua, canh nấm rau củ, canh bí đỏ đậu phộng, canh rau ngót nấu nấm. Nấu nước dùng từ củ cải, bắp, cà rốt cho ngọt.|D=veg
veg|Ăn chay đủ canxi không?|Bổ sung canxi từ đậu phụ, rau xanh đậm (cải, bông cải), hạt chia, sữa hạt bổ sung canxi, sữa và sữa chua (nếu ăn chay có sữa).|D=veg
veg|Ăn chay đủ omega 3 không?|Omega-3 từ hạt chia, hạt lanh, óc chó; DHA/EPA có thể bổ sung từ dầu tảo. Rắc 1 thìa hạt chia vào yến mạch hoặc sinh tố mỗi ngày.|D=veg sku=KH12
veg|Ăn chay có nên ăn đậu xanh không?|Nên, đậu xanh giàu đạm, xơ, dễ tiêu; nấu chè ít đường, cháo đậu xanh, xôi đậu xanh.|D=veg sku=KH14
veg|Ăn chay dịp lễ cho cả nhà|Mâm chay cả nhà: súp bí đỏ hạt điều, đậu phụ sốt nấm, cải thìa xào, canh đậu phụ cà chua, cơm gạo lứt. Mình có thể tính lượng nguyên liệu theo số người.|D=veg
health|Người tiểu đường nên ăn gì?|Người tiểu đường: mỗi bữa nửa đĩa rau, 1/4 đạm nạc, 1/4 tinh bột chậm (gạo lứt, yến mạch, khoai lang); ăn đúng giờ, không bỏ bữa; tránh nước ngọt, bánh kẹo, nước ép. Theo dõi đường huyết theo hướng dẫn bác sĩ.|D=health
health|Thực đơn cho người tiểu đường|Gợi ý: sáng yến mạch với hạt chia (không mật ong); trưa cơm gạo lứt với cá basa hấp và rau; tối gà hầm nấm cà rốt, cải ngọt xào nấm. Ăn tinh bột lượng vừa.|D=health kcal<400
health|Người tiểu đường ăn trái cây gì?|Chọn trái ít ngọt, ăn cả quả: táo, ổi, bưởi, cam, dưa leo. Chuối, xoài ăn lượng nhỏ. Không uống nước ép, ăn trái cây sau bữa chính thay vì lúc đói.|D=health
health|Người tiểu đường có ăn cơm được không?|Được, khoảng nửa đến 1 chén/bữa, ưu tiên gạo lứt. Ăn rau trước, đạm sau, cơm cuối để đường huyết tăng chậm.|D=health sku=KH01
health|Người cao huyết áp nên ăn gì?|Chế độ DASH: nhiều rau, trái cây, ngũ cốc nguyên hạt, sữa ít béo, cá, hạt; muối dưới 5g/ngày; hạn chế đồ kho mặn, đồ hộp, rượu bia.|D=health
health|Người mỡ máu cao nên ăn gì?|Tăng xơ hòa tan (yến mạch, đậu, táo), cá béo 2 lần/tuần, dầu ô liu, hạt; giảm mỡ động vật, da gà, nội tạng, đồ chiên, bánh ngọt, đường.|D=health
health|Bị đau dạ dày nên ăn gì?|Ăn đúng giờ, chia nhỏ bữa, món mềm ấm (cháo, súp, khoai, chuối, trứng hấp, cá hấp); tránh cay, chua, rượu bia, cà phê, ăn khuya. Đau kéo dài hoặc đi ngoài phân đen cần khám ngay.|D=health
health|Bị trào ngược dạ dày nên ăn gì?|Ăn ít, chậm, không nằm ngay sau ăn 2–3 tiếng; tránh đồ chiên, cay, chua, sô cô la, cà phê, rượu bia; chọn món hấp, luộc, súp.|D=health
health|Bị gout nên ăn gì?|Hạn chế nội tạng, thịt đỏ, hải sản, rượu bia, nước ngọt; ăn rau, trứng, sữa ít béo, ngũ cốc; uống 2 lít nước/ngày; giảm cân nếu thừa cân.|D=health noP=bo noP=tom
health|Bị gan nhiễm mỡ nên ăn gì?|Giảm đường, tinh bột trắng, rượu bia, đồ chiên; ăn nhiều rau, cá, đạm nạc, ngũ cốc nguyên hạt; giảm 7–10% cân nặng nếu thừa cân.|D=health
health|Bị thiếu máu nên ăn gì?|Thịt bò, thịt heo nạc, trứng, cá, rau xanh đậm, đậu; ăn kèm vitamin C (cà chua, ớt chuông, chanh); tránh uống trà, cà phê ngay sau bữa.|D=health
health|Bị cảm cúm nên ăn gì?|Ăn cháo gà gừng, súp nóng, canh rau, uống nhiều nước ấm, trái cây giàu vitamin C; nghỉ ngơi. Sốt cao trên 3 ngày hoặc khó thở cần đi khám.|D=health
health|Ăn gì tăng sức đề kháng?|Ăn đa dạng rau quả nhiều màu (vitamin A, C), đạm đủ (kẽm, sắt), sữa chua; ngủ đủ, vận động, giảm căng thẳng. Không có món ăn nào thay được vắc xin.|D=health
health|Bị táo bón nên ăn gì?|Tăng xơ từ rau, khoai lang, yến mạch, chuối chín, gạo lứt; uống đủ nước; vận động. Tăng xơ từ từ để tránh đầy bụng.|D=health
health|Bị tiêu chảy nên ăn gì?|Ăn cháo trắng, chuối chín, khoai tây luộc, cà rốt nấu mềm; uống oresol bù nước; tránh sữa, đồ dầu mỡ, đồ sống. Tiêu chảy kèm sốt cao, phân máu cần đi khám.|D=health
health|Bị mất ngủ nên ăn gì?|Ăn tối sớm và nhẹ, có thể dùng sữa ấm, chuối, yến mạch; tránh cà phê, trà sau 15 giờ, rượu bia buổi tối.|D=health
health|Ăn gì tốt cho tim mạch?|Rau quả, ngũ cốc nguyên hạt, đậu, hạt, cá béo, dầu ô liu; ít muối, ít đường, ít mỡ động vật và đồ chế biến sẵn.|D=health
health|Ăn gì tốt cho mắt?|Cà rốt, bí đỏ, khoai lang (vitamin A), rau xanh đậm (lutein), trứng, cá hồi (omega-3).|D=health
health|Ăn gì đẹp da?|Rau quả nhiều màu (vitamin C, A), cá béo, bơ, hạt, uống đủ nước, ngủ đủ; giảm đường và đồ chiên rán.|D=health
health|Ăn gì tốt cho thận?|Người khỏe: uống đủ nước, ăn nhạt, không lạm dụng đạm và thuốc. Người đã bị bệnh thận cần chế độ riêng theo bác sĩ.|-
health|Bị viêm họng nên ăn gì?|Ăn mềm, ấm: cháo, súp, canh; uống nước ấm pha chanh mật ong (người lớn và trẻ trên 1 tuổi); tránh đồ lạnh, cay.|D=health
health|Bị mụn nên kiêng ăn gì?|Giảm đồ ngọt, nước ngọt, sữa nhiều đường, đồ chiên; tăng rau, cá, hạt. Mụn còn do nội tiết và chăm sóc da, nên gặp bác sĩ da liễu nếu mụn viêm nặng.|D=health
health|Người bị bệnh gan nên ăn gì?|Ăn đủ đạm vừa phải, nhiều rau, ngũ cốc; tránh rượu bia tuyệt đối, hạn chế mỡ, đồ chiên; không tự dùng thuốc nam. Theo chỉ dẫn bác sĩ điều trị.|D=health
health|Ăn gì để hạ đường huyết?|Không có thực phẩm "hạ đường huyết" thần kỳ. Giảm tinh bột tinh chế, đường; tăng rau, đạm, xơ; vận động sau ăn 10–15 phút giúp ổn định đường huyết.|D=health
health|Bị hạ đường huyết phải làm sao?|Nếu run, vã mồ hôi, chóng mặt: ăn ngay 15g đường nhanh (nửa ly nước ngọt, 3 viên kẹo, 1 thìa mật ong), đo lại sau 15 phút. Ngất xỉu cần gọi cấp cứu 115.|-
health|Người bị cao huyết áp có ăn trứng được không?|Được, 1 quả/ngày với người khỏe; chế biến luộc, hấp thay vì chiên; cẩn thận các món trứng kho mặn.|D=health P=trung
health|Người sau mổ nên ăn gì?|Ăn lỏng mềm trước (cháo, súp), sau đó tăng đạm (trứng, cá, thịt nạc) và vitamin C để mau lành vết thương. Theo dặn dò của bác sĩ phẫu thuật.|D=health
health|Bị sỏi thận nên ăn gì?|Uống 2–2,5 lít nước/ngày, ăn nhạt, hạn chế đạm động vật quá nhiều; tùy loại sỏi có thể cần giảm thực phẩm nhiều oxalat. Hỏi bác sĩ về loại sỏi của bạn.|-
health|Bị hội chứng ruột kích thích ăn gì?|Ăn đúng giờ, chia nhỏ bữa, theo dõi món gây triệu chứng (đậu, hành tỏi, sữa, đồ chiên); có thể thử chế độ low-FODMAP với chuyên gia.|D=health
health|Bị viêm đại tràng nên ăn gì?|Ăn chín, mềm, ít dầu; tránh đồ sống, cay, rượu bia, sữa nếu không dung nạp; tăng xơ từ từ khi đỡ. Theo chỉ dẫn bác sĩ tiêu hóa.|D=health
health|Bị suy nhược cơ thể nên ăn gì?|Tăng năng lượng và đạm từ từ: cháo gà, súp bí đỏ, trứng, cá, sữa; chia nhiều bữa nhỏ; ngủ đủ. Mệt kéo dài cần khám để tìm nguyên nhân.|D=health
health|Bị béo phì nên ăn gì?|Giảm calo từ từ, nhiều rau, đạm nạc, tinh bột nguyên hạt; bỏ nước ngọt, đồ chiên; vận động 150–300 phút/tuần. Có thể nhờ bác sĩ dinh dưỡng lập kế hoạch.|D=weightloss
health|Người bị dị ứng hải sản ăn gì?|Tránh tôm, cua, mực, nghêu; đọc kỹ nhãn nước mắm, nước sốt. Đạm thay thế: gà, heo, bò, trứng, đậu phụ. Thêm "tôm" và "cá" vào mục dị ứng trong Hồ sơ gia đình để AI tự loại.|noP=tom noP=ca
health|Người bị dị ứng gluten ăn gì?|Tránh lúa mì, mì Ý, mì soba có pha bột mì, bánh mì; ăn gạo, khoai, bắp, yến mạch không nhiễm gluten. Thêm "gluten" vào mục dị ứng để mình tự loại món.|noA=gluten
health|Người không dung nạp lactose ăn gì?|Dùng sữa không lactose, sữa hạt bổ sung canxi, sữa chua (thường dễ dung nạp hơn), phô mai cứng; lấy canxi từ đậu phụ, rau xanh.|D=health
health|Ăn gì để giảm cholesterol?|Yến mạch, đậu, táo, hạt, cá béo, dầu ô liu; giảm mỡ động vật, nội tạng, da gà, đồ chiên và bánh ngọt có bơ thực vật.|D=health
health|Ăn gì tốt cho xương khớp?|Canxi (sữa, đậu phụ, rau xanh), vitamin D (nắng sáng, cá hồi, trứng), đạm đủ; giữ cân nặng hợp lý; vận động đều.|D=health
health|Ăn gì để giảm stress?|Ăn đủ bữa, đủ đạm và tinh bột chậm (yến mạch, gạo lứt), rau xanh, cá, hạt, chuối; hạn chế cà phê, rượu. Ngủ và vận động quan trọng không kém.|D=health
health|Người bị bệnh tim nên kiêng gì?|Hạn chế muối, mỡ động vật, đồ chiên, nội tạng, đồ chế biến sẵn, rượu bia, nước ngọt. Người suy tim có thể cần hạn chế nước theo bác sĩ.|D=health
health|Bị nhiệt miệng nên ăn gì?|Ăn mềm, mát, ít cay chua: cháo, súp, rau luộc, trái cây giàu vitamin C (không quá chua); uống đủ nước. Nhiệt miệng trên 2 tuần không lành cần đi khám.|D=health
health|Ăn gì để ngủ ngon?|Bữa tối nhẹ, trước ngủ 2–3 tiếng; sữa ấm, chuối, yến mạch; tránh cà phê, trà, rượu và ăn quá no.|D=health
busy|Món ăn nhanh dưới 15 phút|Món dưới 15 phút: yến mạch chuối mật ong (10 phút), trứng ốp la bơ cà chua, bắp luộc với sữa hạnh nhân, rau muống xào tỏi, cải thìa xào tỏi.|time<=15
busy|Món nấu nhanh cho người đi làm|Món nhanh dưới 20–25 phút: cải ngọt xào nấm, ức gà áp chảo bông cải, salad ức gà bơ, bò xào ớt chuông, soba rau củ.|G=busy time<=25
busy|Bữa sáng nhanh trước khi đi làm|Bữa sáng 10 phút: yến mạch chuối, sinh tố xoài chuối hạt chia, khoai lang hấp + trứng luộc (luộc sẵn từ tối), bắp luộc + sữa hạnh nhân.|meal=B time<=15
busy|Cơm hộp mang đi làm nên nấu gì?|Món để hộp ngon: cơm gạo lứt đậu phụ sốt cà, gà xào gừng, cá basa kho tộ, bò xào ớt chuông. Nấu tối hôm trước, để ngăn mát, hâm nóng kỹ trước khi ăn.|meal=L
busy|Cách chuẩn bị đồ ăn cả tuần (meal prep)|Cuối tuần: rửa và cắt rau để hộp, luộc gà/trứng, nấu sẵn gạo lứt, ướp sẵn thịt cá chia phần để ngăn đá. Mỗi tối chỉ cần 15 phút nấu. Bấm "Thêm vào giỏ" ở thực đơn tuần để mua đủ một lần.|G=busy
busy|Tối nay ăn gì?|Mình gợi ý vài món tối hợp với hồ sơ gia đình và ngân sách của bạn bên dưới. Muốn món cụ thể hơn, hãy nói thêm như "món cá", "món chay" hay "dưới 30 phút".|meal=D
busy|Trưa nay ăn gì?|Vài món trưa hợp với nhà bạn ở bên dưới. Bạn có thể nói thêm loại đạm hoặc thời gian nấu để mình lọc kỹ hơn.|meal=L
busy|Sáng nay ăn gì?|Vài món sáng nhanh, đủ chất ở bên dưới, đều nằm trong ngân sách bạn đặt.|meal=B
busy|Lười nấu ăn thì ăn gì cho healthy?|Chọn món 1 nồi/1 chảo: soba rau củ, cơm chiên trứng rau củ, ức gà áp chảo bông cải, mì Ý rau củ. Ít bước, ít chén bát mà vẫn đủ chất.|time<=25
busy|Nấu ăn cho 1 người|Nấu 1 người nên chọn món nhanh, nguyên liệu dùng chung nhiều món (trứng, đậu phụ, rau ăn lá) để không bỏ phí. Bạn đặt số người = 1 trong Hồ sơ gia đình để mình tính lượng mua đúng.|time<=25
busy|Món ăn cho sinh viên rẻ mà đủ chất|Món rẻ, đủ chất: trứng, đậu phụ, rau theo mùa, gạo, cá basa. Ví dụ canh đậu phụ cà chua, trứng cuộn rau củ, cơm chiên trứng. Mình luôn lọc theo ngân sách bạn đặt.|
busy|Món ăn đãi khách cuối tuần|Món đãi khách đẹp mắt: cá hồi nướng chanh và khoai lang, bò lúc lắc khoai tây, đùi gà nướng mật ong, súp bí đỏ hạt điều. Lưu ý các món này chi phí cao hơn ngày thường.|
busy|Món ăn không cần nấu|Món không cần bếp: salad đậu phụ dưa leo, salad ức gà bơ (dùng gà luộc sẵn), sinh tố xoài chuối hạt chia, sữa hạnh nhân với yến mạch ngâm qua đêm.|time<=15
busy|Nấu ăn bằng nồi chiên không dầu|Nồi chiên không dầu hợp với: đùi gà nướng mật ong, cá hồi nướng chanh, khoai lang nướng, ức gà, rau củ nướng. Ít dầu hơn chiên chảo.|
busy|Ăn gì khi làm ca đêm?|Ăn bữa chính trước ca, mang bữa nhẹ giàu đạm (trứng luộc, sữa chua, hạt, chuối) thay vì mì gói, đồ ngọt; hạn chế cà phê 4 tiếng trước khi ngủ.|
busy|Hết ý tưởng nấu ăn|Mình gợi ý vài món khác lạ cho nhà bạn bên dưới. Hoặc gõ "lên thực đơn 7 ngày" để mình lập cả tuần, không trùng món.|
busy|Món ăn cho ngày mưa|Ngày mưa hợp món ấm nóng: gà hầm nấm cà rốt, cháo gà, súp bí đỏ, canh chua cá basa, gà xào gừng.|
busy|Món ăn cho ngày nắng nóng|Ngày nóng nên ăn món thanh mát: canh mồng tơi, canh rau ngót, salad dưa leo đậu phụ, cá hấp, rau luộc; uống đủ nước.|kcal<300
busy|Nấu gì từ đồ có sẵn trong tủ lạnh?|Bạn liệt kê đồ đang có, ví dụ "tủ lạnh còn trứng, cà chua, hành tây", mình sẽ tìm món nấu được và nói còn thiếu gì. Hoặc mở mục Tủ lạnh của tôi.|-
busy|Làm sao để không bỏ phí thực phẩm?|Lên thực đơn trước, mua đúng lượng; dùng đồ dễ hỏng trước; chọn món dùng chung nguyên liệu. Thực đơn tuần của Organica tự ghép món dùng chung (Zero-Waste) và trừ đồ có sẵn trong tủ lạnh.|-
family|Thực đơn cho cả nhà có người già và trẻ nhỏ|Chọn món mềm, ít gia vị cho cả nhà, nêm thêm cho người lớn sau. Món hợp cả ông bà và bé: canh bí đỏ thịt bằm, trứng hấp thịt bằm, súp khoai tây, cháo gà.|G=baby G=elder
family|Bữa cơm gia đình 4 người nấu gì?|Mâm cơm 4 người: 1 món mặn (cá kho, thịt kho trứng, gà xào gừng), 1 món canh (canh chua, rau ngót thịt bằm), 1 món rau (rau muống xào tỏi). Mình có thể lên cả tuần theo ngân sách của bạn.|D=home
family|Mâm cơm truyền thống Việt Nam|Mâm cơm nhà: cá basa kho tộ, canh chua cá basa, rau muống xào tỏi, thịt kho trứng, canh mồng tơi. Chọn "Cơm nhà" trong Hồ sơ gia đình để mình ưu tiên món kiểu này.|D=home
family|Một bữa ăn cân đối gồm những gì?|Theo đĩa ăn cân đối: nửa đĩa rau củ, 1/4 đạm (cá, thịt, trứng, đậu), 1/4 tinh bột (ưu tiên nguyên hạt), kèm trái cây và nước lọc.|
family|Mỗi ngày nên ăn bao nhiêu rau?|Người lớn nên ăn khoảng 400g rau và trái cây mỗi ngày (khoảng 3 phần rau, 2 phần trái cây).|
family|Mỗi người ăn bao nhiêu thịt một bữa?|Khoảng 100–150g thịt/cá sống cho người lớn mỗi bữa chính, trẻ nhỏ 30–60g. Công thức của Organica đã tính sẵn lượng cho 1 người và nhân theo số người trong hồ sơ.|
family|Đi chợ cho cả tuần mua gì?|Mua theo thực đơn: rau ăn lá cho 3–4 ngày đầu, củ quả để lâu (bí đỏ, cà rốt, khoai) cho cuối tuần, thịt cá chia phần cấp đông. Chia đợt giao 2 lần/tuần giúp rau luôn tươi.|-
family|Cách bảo quản rau củ được lâu|Rau ăn lá: bọc giấy, cho túi kín, ngăn mát, dùng trong 3–4 ngày. Củ (khoai, bí, hành, tỏi): nơi khô thoáng, không để tủ lạnh. Cà chua, chuối: để ngoài cho chín.|-
family|Cách bảo quản thịt cá trong tủ lạnh|Thịt cá tươi để ngăn mát 0–4°C dùng trong 1–2 ngày; chia phần nhỏ cấp đông dùng trong 1–3 tháng. Rã đông trong ngăn mát, không rã đông rồi đông lại.|-
family|Thực phẩm hữu cơ là gì?|Thực phẩm hữu cơ được trồng, nuôi không dùng phân bón, thuốc trừ sâu hóa học, chất kích thích tăng trưởng, không biến đổi gen, có chứng nhận (USDA Organic, EU Organic, PGS).|-
family|Ăn đồ hữu cơ có tốt hơn không?|Đồ hữu cơ ít tồn dư thuốc trừ sâu, tốt cho môi trường; giá trị dinh dưỡng tương đương hoặc cao hơn chút. Quan trọng nhất vẫn là ăn đa dạng, đủ rau quả.|-
family|Gia đình có người ăn chay và người ăn mặn|Nấu chung món rau, canh chay, đậu phụ cho cả nhà, thêm 1 món mặn riêng. Món dùng được cho cả hai: canh đậu phụ cà chua, cải ngọt xào nấm, súp bí đỏ.|D=veg
family|Nấu ăn cho người ốm trong nhà|Món mềm, ấm, dễ tiêu: cháo gà, súp bí đỏ, súp khoai tây, trứng hấp; chia nhỏ bữa, uống đủ nước.|G=elder
family|Món ngon cuối tuần cho cả nhà|Cuối tuần thử: bò lúc lắc khoai tây, đùi gà nướng mật ong, cá hồi sốt cà chua, mì Ý sốt cà chua thịt bằm cho các bé.|
family|Món canh ngon dễ nấu|Canh nhanh: canh đậu phụ cà chua (15 phút), canh mồng tơi, rau ngót thịt bằm, canh bí đỏ thịt bằm, canh chua cá basa.|meal=D
family|Món xào ngon|Món xào nhanh: cải ngọt xào nấm, bò xào ớt chuông, gà xào gừng, bắp xào tôm, rau muống xào tỏi.|
family|Món kho ngon|Món kho đậm đà cho bữa cơm nhà: cá basa kho tộ, thịt kho trứng. Kho nhạt hơn nếu nhà có người huyết áp cao.|D=home
family|Món hấp tốt cho sức khỏe|Hấp giữ chất và ít dầu: cá basa hấp, trứng hấp thịt bằm, khoai lang hấp, rau củ hấp.|
family|Món ăn với cá hồi|Cá hồi sốt cà chua, cá hồi nướng chanh và khoai lang nướng. Cá hồi phi lê Organica có thể áp chảo da giòn 8 phút.|P=ca sku=TH03
family|Món ngon từ thịt gà|Ức gà áp chảo bông cải, gà hầm nấm cà rốt, gà xào gừng, đùi gà nướng mật ong, salad ức gà bơ, cháo gà.|P=ga
family|Món ngon từ thịt bò|Bò xào ớt chuông, bò lúc lắc khoai tây. Thăn bò nên xào lửa lớn, nhanh để thịt mềm.|P=bo
family|Món ngon từ tôm|Tôm rim tỏi, bắp xào tôm, canh mồng tơi nấu tôm.|P=tom
family|Món ngon từ trứng|Trứng ốp la bơ cà chua, khoai lang và trứng luộc, trứng cuộn rau củ, thịt kho trứng, trứng hấp thịt bằm, cơm chiên trứng rau củ.|P=trung
family|Món ngon từ thịt heo|Canh bí đỏ thịt bằm, rau ngót thịt bằm, thịt kho trứng, mì Ý sốt cà chua thịt bằm.|P=heo
family|Món ngon từ cá basa|Cá basa kho tộ, cá basa hấp, canh chua cá basa. Cá basa ít xương, giá mềm, hợp cả trẻ nhỏ và người già.|sku=TH07
family|Món ngon từ đậu phụ|Đậu phụ sốt nấm, canh đậu phụ cà chua, salad đậu phụ dưa leo, cơm gạo lứt đậu phụ sốt cà.|P=dau
family|Món ngon từ bí đỏ|Cháo bí đỏ cà rốt, canh bí đỏ thịt bằm, súp bí đỏ hạt điều.|sku=RAU05
family|Món ngon từ khoai lang|Khoai lang hấp và trứng luộc, cá hồi nướng chanh và khoai lang nướng.|sku=RAU07
family|Món ngon từ cà chua|Canh đậu phụ cà chua, cá hồi sốt cà chua, mì Ý sốt cà chua thịt bằm, cơm gạo lứt đậu phụ sốt cà.|sku=RAU03
family|Món ngon từ nấm|Cải ngọt xào nấm, gà hầm nấm cà rốt, đậu phụ sốt nấm.|sku=RAU09
shop|Phí giao hàng bao nhiêu?|Phí giao hàng 25.000đ/đơn, miễn phí với đơn từ 500.000đ. Nếu chia nhiều đợt giao (giao lạnh), mỗi đợt sau tính thêm 15.000đ.|-
shop|Bao lâu thì giao hàng tới?|Đơn đặt trước 20 giờ được giao trong khung giờ bạn chọn của ngày hôm sau. Nội thành TP HCM và Hà Nội có giao nhanh 2 giờ ở một số quận.|-
shop|Có giao hàng tận nhà không?|Có, Organica giao tận nhà trong TP HCM, Hà Nội, Hạ Long. Bạn chọn khung giờ giao ở bước thanh toán và có thể chia đơn thực đơn tuần thành 2–3 đợt để rau luôn tươi.|-
shop|Chia đợt giao là gì?|Với đơn theo thực đơn tuần, đồ tươi dễ hỏng được chia 2–3 đợt trong tuần, đúng ngày cần nấu, để rau thịt luôn tươi. Đợt đầu theo phí thường, mỗi đợt sau 15.000đ.|-
shop|Có những phương thức thanh toán nào?|Organica nhận COD (trả tiền khi nhận hàng), MoMo, ZaloPay, VNPay, ShopeePay, chuyển khoản VietQR và thẻ Visa/Mastercard/JCB.|-
shop|Đổi trả hàng như thế nào?|Hàng hư, dập, không đúng mô tả: chụp ảnh và gửi yêu cầu đổi trả trong mục Đơn hàng trong 24 giờ. CSKH phản hồi trong 2 giờ, hoàn tiền hoặc giao bù.|-
shop|Hoàn tiền mất bao lâu?|Hoàn về ví điện tử trong 1–3 ngày làm việc, về thẻ ngân hàng 5–7 ngày làm việc, hoặc hoàn thành điểm thưởng ngay lập tức.|-
shop|Tích điểm thành viên như thế nào?|Mỗi đơn hoàn tất được cộng điểm theo giá trị đơn. Điểm dùng để giảm giá đơn sau (tối đa 50% giá trị đơn) hoặc đổi voucher, quà trong mục Thành viên.|-
shop|Hạng thành viên có những gì?|Organica có các hạng thành viên theo tổng điểm tích lũy; hạng Gold trở lên được voucher riêng và ưu đãi thêm. Xem hạng và quyền lợi trong mục Tài khoản > Thành viên.|-
shop|Sản phẩm có chứng nhận hữu cơ không?|Sản phẩm hữu cơ của Organica có chứng nhận USDA Organic, EU Organic hoặc PGS Việt Nam; thông tin chứng nhận và xuất xứ ghi ở trang chi tiết từng sản phẩm.|-
shop|Có xuất hóa đơn VAT không?|Có. Ở bước thanh toán, bật "Xuất hóa đơn VAT" và nhập tên công ty, mã số thuế (10 hoặc 13 số), email nhận hóa đơn.|-
shop|Làm sao hủy đơn hàng?|Vào Đơn hàng, chọn đơn đang chờ xác nhận và bấm Hủy đơn. Tiền đã thanh toán sẽ được hoàn về phương thức ban đầu.|-
shop|Thực đơn tuần có tự trừ đồ có sẵn không?|Có. Thêm nguyên liệu vào Tủ lạnh của tôi, AI sẽ ưu tiên dùng và không thêm chúng vào giỏ. Bạn cũng có thể đánh dấu "nhà có sẵn" từng món trong danh sách đi chợ.|-
shop|Hotline Organica là gì?|Hotline 1900 6868 (7:00–21:00 hằng ngày), Zalo OA Organica, hoặc chat trong mục Hỗ trợ.|-
shop|Làm sao thay đổi ngân sách?|Vào Tài khoản > Hồ sơ gia đình, kéo thanh "Ngân sách mỗi tuần" rồi bấm Lưu. Mình sẽ gợi ý món và lập thực đơn trong ngân sách mới.|-
shop|Làm sao thêm dị ứng vào hồ sơ?|Vào Tài khoản > Hồ sơ gia đình, chọn các chất dị ứng (tôm, cá, trứng, đậu nành, gluten, hạt) và ghi món cần tránh. AI sẽ tự loại các món đó.|-
shop|Mua thực đơn tuần như thế nào?|Lên thực đơn với Trợ lý AI, mở Thực đơn tuần, bấm thêm nguyên liệu vào giỏ. App tự quy đổi sang số gói thật và bỏ qua đồ bạn đã có.|-
shop|Có ứng dụng trên điện thoại không?|Đây là bản mô phỏng ứng dụng di động Organica. Bạn có thể mở trên điện thoại qua đường link localhost/GitHub Pages để dùng như app.|-
shop|Rau có bị dập khi giao không?|Rau được đóng gói chống dập và giao bằng thùng lạnh. Nếu nhận hàng bị dập, chụp ảnh gửi đổi trả trong 24 giờ để được hoàn tiền hoặc giao bù.|-
shop|Có giao hàng tới quận của tôi không?|Organica giao trong nội thành TP HCM, Hà Nội và Hạ Long. Giao nhanh 2 giờ ở Quận 1, Quận 3, TP Thủ Đức, Bình Thạnh, Tây Hồ; các quận khác giao theo khung giờ bạn chọn vào ngày hôm sau.|-
shop|Rau có thuốc trừ sâu không?|Rau hữu cơ của Organica không dùng thuốc trừ sâu, phân bón hóa học; mỗi lô có mã chứng nhận ghi ở trang sản phẩm. Bạn vẫn nên rửa rau dưới vòi nước trước khi nấu.|-
shop|Sản phẩm có tươi không, hạn dùng bao lâu?|Rau củ được thu hoạch và giao trong 24–48 giờ, hạn dùng và cách bảo quản ghi ở trang từng sản phẩm. App ưu tiên giao lô có hạn gần nhất còn trong hạn an toàn.|-
shop|Mua số lượng lớn có giảm giá không?|Đơn từ 500.000đ được miễn phí giao hàng. Đơn số lượng lớn cho công ty, nhà hàng vui lòng liên hệ hotline 1900 6868 để được báo giá riêng.|-
`;

// Ghi chú từng nguyên liệu cho 5 nhóm: [trẻ em, bà bầu, người già, ăn kiêng/giảm cân, tiểu đường]
const KB_FOOD = {
  RAU01: ['Được từ 6 tháng: luộc chín, xay nhuyễn với cháo; giàu sắt, vitamin A.', 'Tốt: giàu folate, canxi, chất xơ giúp giảm táo bón. Rửa kỹ, nấu chín.', 'Tốt: nấu canh hoặc luộc mềm, nhiều xơ, dễ tiêu.', 'Rất hợp: khoảng 15 kcal/100g, nhiều xơ, no lâu.', 'Ăn thoải mái: rất ít đường bột.'],
  RAU02: ['Từ 8–9 tháng, chỉ lấy ngọn non luộc mềm, băm nhỏ.', 'Được, nấu chín; nhiều xơ và sắt. Rau muống luộc giúp giảm táo bón.', 'Ăn phần ngọn non, luộc mềm. Người đang uống thuốc chống đông nên ăn lượng đều đặn.', 'Hợp: khoảng 20 kcal/100g; xào ít dầu hoặc luộc.', 'Ăn được thoải mái, nên luộc thay vì xào nhiều dầu.'],
  RAU03: ['Từ 7–8 tháng: bỏ vỏ, bỏ hạt, nấu chín với cháo/súp.', 'Tốt: vitamin C giúp hấp thu sắt, có lycopene. Ăn chín hoặc rửa thật kỹ nếu ăn sống.', 'Tốt: nấu canh, sốt; ai bị trào ngược nên ăn ít.', 'Rất hợp: khoảng 18 kcal/100g.', 'Ăn được: chỉ số đường huyết thấp.'],
  RAU04: ['Rất hợp ăn dặm từ 6 tháng: hấp mềm, nghiền nhuyễn; ngọt tự nhiên, giàu beta-caroten.', 'Tốt: giàu vitamin A (dạng beta-caroten an toàn), xơ.', 'Tốt cho mắt; nấu mềm trong canh, súp, hầm.', 'Hợp: khoảng 40 kcal/100g, ăn sống hoặc hấp.', 'Ăn được lượng vừa; cà rốt sống tăng đường huyết chậm hơn cà rốt nấu nhừ.'],
  RAU05: ['Rất hợp ăn dặm từ 6 tháng: ngọt, mềm, giàu beta-caroten. Cháo bí đỏ, súp bí đỏ.', 'Tốt: giàu vitamin A, xơ, kali; nấu canh, súp.', 'Tốt: mềm, dễ tiêu, nấu canh thịt bằm hoặc súp.', 'Được: khoảng 26 kcal/100g, nhưng ăn súp bí đỏ không thêm kem.', 'Ăn lượng vừa: bí đỏ nấu nhừ làm đường huyết tăng khá nhanh, nên ăn kèm đạm và rau.'],
  RAU06: ['Từ 7 tháng: hấp mềm, nghiền; dễ gây đầy hơi, cho ăn lượng nhỏ.', 'Rất tốt: giàu folate, vitamin C, canxi.', 'Tốt: hấp mềm; nhiều xơ và vitamin K.', 'Rất hợp: khoảng 34 kcal/100g, nhiều xơ.', 'Rất hợp: ít tinh bột, nhiều xơ.'],
  RAU07: ['Rất hợp ăn dặm từ 6 tháng: hấp/nướng rồi nghiền; giúp bé đi ngoài dễ.', 'Tốt: nhiều xơ, vitamin A, giảm táo bón.', 'Tốt: mềm, nhiều xơ, chống táo bón.', 'Được, thay cho cơm: khoảng 86 kcal/100g, no lâu.', 'Ăn thay cơm, lượng vừa (1 củ nhỏ); khoai lang luộc tốt hơn nướng.'],
  RAU08: ['Dùng ít làm thơm cháo cho bé từ 1 tuổi.', 'Được, dùng làm gia vị, rửa kỹ.', 'Được, làm món dậy mùi kích thích ăn ngon.', 'Gần như không có calo, tăng vị cho món ít dầu.', 'Ăn thoải mái.'],
  RAU09: ['Từ 1 tuổi, thái nhỏ, nấu chín mềm; nấm dai nên tránh cho bé quá nhỏ.', 'Tốt: có vitamin B, D; nấu chín kỹ.', 'Được, thái mỏng, nấu mềm, hợp món hầm.', 'Rất hợp: khoảng 35 kcal/100g, vị đậm thay thịt.', 'Rất hợp: ít tinh bột.'],
  RAU10: ['Từ 7–8 tháng: đậu phụ non nghiền với cháo; nguồn đạm, canxi.', 'Tốt: đạm thực vật, canxi; nấu chín.', 'Rất tốt: mềm, nhiều đạm, dễ tiêu.', 'Rất hợp: khoảng 76 kcal/100g, nhiều đạm.', 'Rất hợp: đạm thực vật, gần như không đường.'],
  RAU11: ['Dùng rất ít, phi thơm cho bé trên 1 tuổi.', 'Được, làm gia vị; không cần ăn tỏi sống nhiều.', 'Được, giúp món dậy mùi; người dùng thuốc chống đông không nên ăn tỏi sống nhiều.', 'Gia vị gần như không calo, giúp món ít dầu ngon hơn.', 'Ăn được làm gia vị.'],
  RAU12: ['Từ 8 tháng, nấu chín mềm trong súp, cháo để tăng vị ngọt.', 'Được, nấu chín; người ợ nóng nên ăn ít.', 'Được, nấu mềm.', 'Hợp: khoảng 40 kcal/100g.', 'Ăn được.'],
  RAU13: ['Từ 1 tuổi: gọt vỏ, cắt thanh cho bé gặm (có người lớn trông).', 'Được, rửa kỹ, mát và nhiều nước.', 'Được, gọt vỏ; ai lạnh bụng ăn ít.', 'Rất hợp: khoảng 15 kcal/100g, ăn vặt lý tưởng.', 'Rất hợp: ăn thoải mái.'],
  RAU14: ['Trẻ trên 2 tuổi, rửa thật kỹ, thái nhỏ.', 'Được, nhưng phải rửa rất kỹ hoặc ngâm nước muối loãng vì ăn sống.', 'Được nếu tiêu hóa tốt; người bụng yếu nên ăn rau chín.', 'Rất hợp: khoảng 15 kcal/100g.', 'Rất hợp.'],
  RAU15: ['Từ 8–9 tháng: xay nhuyễn, lọc vỏ hạt, nấu cháo/súp.', 'Tốt: xơ, folate, năng lượng.', 'Được nếu răng tốt; xay súp nếu răng yếu.', 'Được lượng vừa: 1 bắp khoảng 90–100 kcal.', 'Ăn thay tinh bột, nửa đến 1 bắp/bữa.'],
  RAU16: ['Từ 9 tháng: nấu chín mềm, bỏ vỏ; giàu vitamin C.', 'Tốt: rất giàu vitamin C, giúp hấp thu sắt.', 'Được, xào mềm.', 'Rất hợp: khoảng 30 kcal/100g.', 'Rất hợp.'],
  RAU17: ['Từ 6–7 tháng: luộc mềm, xay nhuyễn.', 'Tốt: canxi, folate, vitamin C.', 'Tốt: mềm, dễ tiêu.', 'Rất hợp: khoảng 13 kcal/100g.', 'Rất hợp.'],
  RAU18: ['Dùng ít cho bé trên 1 tuổi để khử tanh cá, thịt.', 'Tốt: nước gừng ấm giúp giảm nghén; lượng vừa.', 'Tốt: làm ấm bụng, kích thích ăn ngon.', 'Gần như không calo.', 'Ăn được.'],
  RAU19: ['Vài giọt chanh trộn món cho bé trên 1 tuổi; không cho uống nước chanh đặc.', 'Được, giúp giảm nghén và tăng hấp thu sắt.', 'Được; người đau dạ dày nên dùng ít.', 'Nước chanh không đường rất hợp.', 'Nước chanh không đường rất hợp.'],
  RAU20: ['Từ 6–7 tháng: luộc, nghiền mịn hoặc nấu súp.', 'Được, luộc/hấp; hạn chế khoai tây chiên.', 'Tốt: mềm, dễ ăn trong súp.', 'Được lượng vừa thay cơm, tránh chiên.', 'Ăn lượng nhỏ thay cơm; khoai tây làm đường huyết tăng nhanh.'],
  RAU21: ['Từ 7 tháng: nấu chín, xay với cháo; giàu sắt.', 'Ăn chín bình thường được; chỉ tránh nước rau ngót sống lượng nhiều, nhất là 3 tháng đầu.', 'Tốt: nấu canh mềm, nhiều xơ.', 'Rất hợp: khoảng 35 kcal/100g.', 'Rất hợp.'],
  RAU22: ['Từ 7 tháng: nấu chín, xay nhuyễn; giúp nhuận tràng.', 'Tốt: nhiều xơ, giúp chống táo bón.', 'Tốt: mềm, nhuận tràng.', 'Rất hợp: khoảng 19 kcal/100g.', 'Rất hợp.'],
  RAU23: ['Từ 8 tháng: luộc mềm, xay; có thể gây đầy hơi.', 'Tốt: nhiều vitamin C, xơ.', 'Được, luộc mềm; có thể gây đầy bụng.', 'Rất hợp: khoảng 25 kcal/100g.', 'Rất hợp.'],
  TH01: ['Từ 7 tháng: luộc/hấp chín, xay nhuyễn; đạm dễ tiêu, ít gây dị ứng.', 'Tốt: đạm nạc, nấu chín kỹ.', 'Tốt: xé nhỏ hoặc băm; đạm dễ tiêu.', 'Rất hợp: khoảng 120 kcal/100g, 23g đạm.', 'Rất hợp: đạm nạc, không đường.'],
  TH02: ['Từ 7 tháng: băm nhuyễn, nấu chín kỹ; giàu sắt, kẽm.', 'Tốt: đạm, sắt, B1; nấu chín kỹ.', 'Được: băm hoặc thái mỏng, bỏ mỡ.', 'Được: chọn nạc, khoảng 140–150 kcal/100g.', 'Được: đạm nạc, kho nhạt, không kho đường.'],
  TH03: ['Từ 7 tháng: hấp chín, gỡ xương, tán nhuyễn; giàu DHA cho não.', 'Rất tốt: DHA, ít thủy ngân; luôn nấu chín, không ăn sống.', 'Rất tốt: omega-3 cho tim mạch, thịt mềm.', 'Hợp: khoảng 200 kcal/100g, chất béo tốt; áp chảo/nướng không dầu.', 'Rất hợp: đạm và chất béo tốt.'],
  TH04: ['Lòng đỏ từ 6–7 tháng, cả quả từ khoảng 8–12 tháng; luôn nấu chín kỹ.', 'Tốt: 1 quả/ngày, chín kỹ, không ăn lòng đào.', 'Tốt: trứng hấp, luộc; người mỡ máu cao 3–4 quả/tuần.', 'Rất hợp: khoảng 70 kcal/quả, no lâu.', 'Hợp: đạm tốt, không làm tăng đường huyết.'],
  TH05: ['Từ 7–8 tháng: chín kỹ, xay nhuyễn, thử lượng nhỏ vì dễ dị ứng.', 'Được nếu không dị ứng, chín kỹ; tránh gỏi tôm.', 'Được lượng vừa; người bị gout nên hạn chế.', 'Rất hợp: khoảng 100 kcal/100g, nhiều đạm.', 'Hợp: đạm nạc.'],
  TH06: ['Từ 7 tháng: xay nhuyễn, nấu chín; giàu sắt phòng thiếu máu.', 'Tốt: sắt, kẽm, B12; chín kỹ, không ăn tái.', 'Được: thái mỏng ngang thớ, nấu mềm; người bị gout ăn ít.', 'Được: thăn nạc khoảng 150–170 kcal/100g.', 'Hợp: đạm, nên xào ít dầu.'],
  TH07: ['Từ 7 tháng: hấp chín, ít xương, tán nhuyễn.', 'Tốt: cá ít thủy ngân, nấu chín.', 'Rất tốt: thịt mềm, ít xương, dễ tiêu.', 'Hợp: khoảng 90–120 kcal/100g; hấp hoặc nấu canh chua.', 'Rất hợp: kho nhạt, không kho đường.'],
  TH08: ['Từ 7 tháng: bỏ da, luộc/hầm mềm, xé nhỏ.', 'Tốt: đạm, sắt; nấu chín kỹ.', 'Được: hầm mềm, bỏ da.', 'Được: bỏ da, khoảng 170 kcal/100g.', 'Hợp: bỏ da, hầm hoặc nướng.'],
  TR01: ['Rất hợp từ 6 tháng: chuối chín nghiền mịn.', 'Tốt: kali, B6 giúp giảm nghén, chuột rút.', 'Tốt: mềm, dễ ăn; người bệnh thận cần hỏi bác sĩ vì nhiều kali.', 'Được: 1 quả khoảng 100 kcal, ăn trước tập.', 'Ăn nửa quả đến 1 quả nhỏ, chọn chuối vừa chín.'],
  TR02: ['Rất hợp từ 6 tháng: bơ chín dầm; chất béo tốt cho não.', 'Tốt: folate, chất béo tốt, kali.', 'Tốt: mềm, nhiều chất béo tốt.', 'Được lượng vừa: khoảng 160 kcal/100g, 1/4–1/2 quả.', 'Hợp: rất ít đường, giúp no lâu.'],
  TR03: ['Từ 6 tháng: hấp mềm, nghiền; từ 1 tuổi cắt lát mỏng.', 'Tốt: nhiều xơ, ăn cả vỏ đã rửa sạch.', 'Được: gọt vỏ, hấp mềm nếu răng yếu.', 'Rất hợp: khoảng 52 kcal/100g, no lâu.', 'Hợp: 1 quả nhỏ, ăn cả quả không ép nước.'],
  TR04: ['Từ 6–7 tháng: xoài chín nghiền; ăn lượng nhỏ.', 'Được: vitamin A, C; ăn vừa phải nếu tiểu đường thai kỳ.', 'Được lượng vừa.', 'Ăn ít: khoảng 60 kcal/100g nhưng nhiều đường.', 'Hạn chế: vài miếng nhỏ sau bữa ăn.'],
  KH01: ['Từ 1 tuổi: nấu nhừ, trộn với gạo trắng; trẻ nhỏ khó tiêu gạo lứt.', 'Tốt: nhiều xơ, B1, ổn định đường huyết.', 'Được: nấu nhừ, ngâm trước 4–6 tiếng; người tiêu hóa kém trộn với gạo trắng.', 'Rất hợp: no lâu; lượng nửa đến 1 chén.', 'Rất hợp: thay gạo trắng, lượng vừa.'],
  KH02: ['Từ 6–7 tháng: nấu cháo yến mạch xay mịn.', 'Tốt: xơ, sắt, giúp giảm táo bón.', 'Rất tốt: mềm, nhiều xơ hòa tan giảm cholesterol.', 'Rất hợp: no lâu; 40–50g/bữa.', 'Rất hợp: chọn yến mạch cán, không thêm đường.'],
  KH03: ['Thêm 1 thìa vào cháo cho bé từ 6 tháng.', 'Tốt: chất béo tốt, dùng trộn salad, nấu ăn.', 'Rất tốt cho tim mạch, thay mỡ động vật.', 'Dùng lượng nhỏ: 1 thìa khoảng 120 kcal.', 'Hợp: chất béo tốt.'],
  KH04: ['Không nêm cho bé dưới 1 tuổi; từ 1 tuổi dùng rất ít.', 'Được, nêm nhạt để tránh phù.', 'Dùng ít vì nhiều muối, nhất là người huyết áp cao.', 'Không calo đáng kể nhưng nhiều muối, dùng ít.', 'Được, nhưng ăn nhạt.'],
  KH05: ['Tuyệt đối không cho bé dưới 1 tuổi. Từ 1 tuổi dùng lượng nhỏ.', 'Được lượng nhỏ: mật ong an toàn cho mẹ bầu.', 'Được lượng nhỏ pha nước ấm.', 'Hạn chế: 1 thìa khoảng 60 kcal.', 'Hạn chế: mật ong vẫn là đường, làm tăng đường huyết.'],
  KH06: ['Không cho trẻ dưới 4 tuổi ăn hạt nguyên vì dễ hóc; có thể xay mịn trộn cháo từ 7 tháng nếu không dị ứng.', 'Tốt: chất béo tốt, kẽm, magie; 1 nắm nhỏ/ngày.', 'Được: xay hoặc nấu súp nếu răng yếu.', 'Ăn ít: khoảng 15–20g/ngày (khoảng 90–110 kcal).', 'Hợp: một nắm nhỏ, chọn loại không muối, không đường.'],
  KH08: ['Từ 1 tuổi: nấu mềm, cắt ngắn; có gluten.', 'Được: nhiều xơ hơn mì trắng.', 'Được: nấu mềm, nhiều rau.', 'Hợp: no lâu hơn mì trắng; lượng vừa.', 'Hợp hơn mì trắng, lượng vừa.'],
  KH09: ['Rất hợp nấu cháo ăn dặm từ 6 tháng.', 'Được: kết hợp gạo lứt để thêm xơ.', 'Được: nấu cơm mềm, cháo.', 'Được lượng vừa; trộn gạo lứt để no lâu hơn.', 'Ăn lượng ít, nên trộn với gạo lứt.'],
  KH10: ['Không nêm cho bé dưới 1 tuổi.', 'Được, nêm nhạt.', 'Dùng ít vì nhiều muối.', 'Dùng ít vì nhiều muối.', 'Được, nêm nhạt.'],
  KH11: ['Từ 9 tháng: nấu mềm, cắt ngắn; có gluten.', 'Được: mì nguyên cám nhiều xơ.', 'Được: nấu mềm hơn bình thường.', 'Hợp lượng vừa: chọn sốt cà chua thay sốt kem.', 'Hợp hơn mì trắng; luộc vừa chín tới (al dente) để đường huyết tăng chậm.'],
  KH12: ['Từ 1 tuổi: ngâm nở hoàn toàn rồi mới cho ăn.', 'Tốt: omega-3, xơ, canxi; luôn ngâm nở trước khi ăn.', 'Tốt: ngâm nở, giúp chống táo bón; uống đủ nước.', 'Hợp: 1 thìa/ngày, giúp no lâu.', 'Rất hợp: nhiều xơ, ít đường.'],
  KH13: ['Không thay sữa mẹ/sữa công thức cho bé dưới 1 tuổi; trẻ lớn dùng làm đồ uống phụ.', 'Được: chọn loại bổ sung canxi, ít đường.', 'Được: dễ tiêu cho người không dung nạp lactose.', 'Hợp: loại không đường khoảng 15–30 kcal/100ml.', 'Hợp: loại không đường.'],
  KH14: ['Từ 7–8 tháng: nấu nhừ, xay mịn với cháo.', 'Tốt: folate, đạm, xơ.', 'Tốt: nấu cháo mềm, dễ tiêu.', 'Được: nhiều đạm và xơ; chè đậu xanh nấu ít đường.', 'Hợp lượng vừa, không nấu chè nhiều đường.'],
};
const KB_FOOD_Q = [
  ['baby', 'Bé ăn {n} được không?'],
  ['pregnant', 'Bà bầu ăn {n} có tốt không?'],
  ['elder', 'Người già ăn {n} được không?'],
  ['diet', 'Ăn kiêng giảm cân có ăn {n} được không?'],
  ['health', 'Người tiểu đường ăn {n} được không?'],
];
