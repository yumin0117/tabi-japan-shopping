# tabi · 내 여행 공간

**[여행 지도와 일정표 열기](https://yumin0117.github.io/tabi-japan-shopping/?view=map)**

이 브라우저에서 마지막으로 열었던 여행 지도가 표시됩니다. 처음 사용하는 기기에서는 도쿄 미리보기 지도가 열립니다. 친구에게 받은 전체 공유 링크를 입력하면 같은 여행 일정과 사진을 볼 수 있습니다.

컴퓨터를 켜 두지 않아도 휴대폰에서 사용하는 일본 여행 쇼핑 노트입니다.

## 사용하기

1. 공간을 열고 **사진 추가**를 누르세요. 이름 자동 인식 없이 한 장씩 저장됩니다. 한 장을 올리면 바로 메모를 쓸 수 있습니다. 여러 장을 올렸다면 각 사진을 눌러 메모를 남기세요.
2. 사진 오른쪽 위 체크를 누르면 **구매 예정**에서 **구매완료**로 이동합니다. 체크를 해제하면 돌아옵니다.
3. **일정표 보기**에서 같은 공유 링크를 쓰는 사람들과 일차별 지도를 보고 메모를 남깁니다.
4. **공유**로 전체 링크를 복사하세요. 링크를 가진 사람은 모든 공간과 일정표를 보고 수정할 수 있습니다. 비공개 링크는 GitHub에 올리지 마세요.

## 개발 / VS Code

소스 ZIP을 받은 경우 `tabi-japan-shopping-source.zip`의 압축을 풀고 VS Code로 여세요. Node.js 22.13 이상이 필요합니다.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_easy_vision.sql
npm run dev
```

처음 만든 로컬 DB에만 SQL을 한 번 적용합니다. 이후에는 `npm run dev`만 실행합니다. 주소는 http://127.0.0.1:5173/app.html 입니다.

`npm test`는 공유 공간 분리, 수정 충돌, 제품 기록, 중복 방지, 외부 AI 호출 금지, 이름 대조와 영역 유효성을 검증합니다.

기록은 D1, 사진은 R2에 저장합니다.

GitHub Pages는 main 브랜치의 docs 폴더를 사용합니다. 기존 Sites 서버는 사진과 공유 기록을 저장합니다. 기존 공간은 이전 공유 링크에서 #room=부터 끝까지 새 주소 뒤에 붙여 열거나 기존 화면에서 공유를 다시 누르세요.
