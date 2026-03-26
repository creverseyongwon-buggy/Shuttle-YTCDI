document.addEventListener("DOMContentLoaded", () => {
    let map = null;
    let currentPolyline = null;
    let currentMarkers = [];
    let currentInfoWindows = [];
    let academyMarker = null;

    // 설정: 구글 스프레드시트 CSV 내보내기 URL
    const SHEET_CSV_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vRnZPdEMTcTKcItdhXQnx349xMlpMFGVFm0HUH9H48Pz2a_pCjO_ijc6bUEW1cw8p4FZuyBUKqMNrP2/pub?output=csv";

    // 전역 상태 데이터
    let globalShuttleData = {
        academyLocation: { lat: 37.253235, lng: 127.072274 },
        shuttles: []
    };

    // DOM Elements
    const busSelector = document.getElementById("busSelector");
    const sheetTitle = document.getElementById("sheetTitle");
    const stopList = document.getElementById("stopList");
    const bottomSheet = document.getElementById("bottomSheet");
    const dragHandle = document.querySelector(".drag-handle");
    const adminBtn = document.getElementById("adminBtn");

    // 1. 데이터 불러오기 시작
    async function loadDataFromSheet() {
        try {
            console.log("시트 데이터 로드 중...");
            const response = await fetch(SHEET_CSV_URL);
            if (!response.ok) throw new Error(`HTTP 에러: ${response.status}`);
            const csvText = await response.text();

            parseCSVData(csvText);
            renderBusButtons(); // 지도는 이미 초기화됨, 버튼만 추가
        } catch (error) {
            console.error("데이터 로드 실패:", error);
            // CORS 등의 원인으로 데이터 로딩 실패 시 안내 (지도는 이미 표시됨)
            stopList.innerHTML = `<div class="empty-state">⚠️ 데이터 로드 실패<br><small style="opacity:0.6">${error.message}</small><br><br>로컬 테스트 시 <b>server.js</b>를 먼저 실행해 주세요.</div>`;
        }
    }

    function parseCSVData(csv) {
        const lines = csv.split('\n').filter(line => line.trim() !== '');
        const rows = lines.slice(1);
        let busGroups = {};
        let academy = null;

        rows.forEach(row => {
            const cols = row.split(',');
            if (cols.length < 4) return;
            const busNo = cols[0].trim();
            const stopName = cols[1].trim();
            const lat = parseFloat(cols[2]);
            const lng = parseFloat(cols[3]);
            const time = cols[4] ? cols[4].trim() : "";
            const order = parseInt(cols[8]) || 999;

            if (stopName.includes("청담어학원")) {
                academy = { name: stopName, location: new naver.maps.LatLng(lat, lng), time };
                globalShuttleData.academyLocation = { lat, lng };
            } else if (busNo && busNo !== "-") {
                if (!busGroups[busNo]) busGroups[busNo] = [];
                busGroups[busNo].push({
                    name: stopName,
                    location: new naver.maps.LatLng(lat, lng),
                    time,
                    order
                });
            }
        });

        const colors = ["#FF5252", "#448AFF", "#00BFA5", "#FFAB40", "#7C4DFF"];
        let colorIdx = 0;

        globalShuttleData.shuttles = Object.keys(busGroups).map(busNo => {
            const sortedStops = busGroups[busNo].sort((a, b) => a.order - b.order);
            if (academy) {
                sortedStops.push({ ...academy, order: 9999 });
            }

            return {
                id: busNo,
                name: `${busNo}호차`,
                color: colors[colorIdx++ % colors.length],
                stops: sortedStops
            };
        });
    }

    // 2. 네이버 지도 초기화
    function initMap() {
        if (typeof naver === 'undefined' || !naver.maps) {
            console.error("네이버 지도 API 라이브러리가 로드되지 않았습니다.");
            return;
        }

        const academyPos = new naver.maps.LatLng(globalShuttleData.academyLocation.lat, globalShuttleData.academyLocation.lng);

        const mapOptions = {
            center: academyPos,
            zoom: 14,
            minZoom: 10,
            logoControl: false,
            mapDataControl: false,
            zoomControl: false,
            scaleControl: false
        };

        map = new naver.maps.Map('map', mapOptions);

        // 학원 마커 커스텀
        const academyIcon = {
            content: `
                <div style="background:#222; color:white; padding:8px 14px; border-radius:30px; font-weight:bold; box-shadow:0 4px 10px rgba(0,0,0,0.3); font-size:13px; font-family:'Pretendard'; white-space:nowrap;">🏢 청담 영통브랜치</div>
            `,
            anchor: new naver.maps.Point(70, 15)
        };

        academyMarker = new naver.maps.Marker({
            position: academyPos,
            map: map,
            icon: academyIcon
        });
        // 버튼 렌더링은 loadDataFromSheet() 완료 후 호출됨
    }

    function renderBusButtons() {
        busSelector.innerHTML = "";
        globalShuttleData.shuttles.forEach(bus => {
            const btn = document.createElement("button");
            btn.className = "bus-btn";
            btn.innerText = bus.name;
            btn.onclick = () => {
                document.querySelectorAll(".bus-btn").forEach(b => b.classList.remove("active"));
                btn.classList.add("active");
                document.documentElement.style.setProperty('--primary-color', bus.color);
                bottomSheet.classList.add("open");

                renderStopList(bus);
                drawMapOverlays(bus);
            };
            busSelector.appendChild(btn);
        });
    }

    function renderStopList(bus) {
        sheetTitle.innerText = bus.name;
        stopList.innerHTML = "";
        bus.stops.forEach((stop, index) => {
            const item = document.createElement("div");
            item.className = "stop-item";
            item.innerHTML = `
                <div class="stop-time" style="color:${bus.color}">${stop.time}</div>
                <div class="stop-info">${stop.name}</div>
            `;
            item.onclick = () => {
                map.panTo(stop.location);
                currentInfoWindows.forEach(iw => iw.close());
                if (currentInfoWindows[index]) currentInfoWindows[index].open(map, currentMarkers[index]);
            };
            stopList.appendChild(item);
        });
    }

    // 길찾기 오버레이
    async function drawMapOverlays(bus) {
        if (!map) return;
        if (currentPolyline) currentPolyline.setMap(null);
        currentMarkers.forEach(m => m.setMap(null));
        currentInfoWindows.forEach(iw => iw.close());
        currentMarkers = [];
        currentInfoWindows = [];

        // 1. 모든 정류장 위치를 쉼표로 연결한 좌표 문자열 생성
        // 첫 정류장(출발지), 마지막 정류장(학원-목적지), 그 외(경유지)
        const start = `${bus.stops[0].location.lng()},${bus.stops[0].location.lat()}`;
        const end = `${bus.stops[bus.stops.length - 1].location.lng()},${bus.stops[bus.stops.length - 1].location.lat()}`;

        // 경유지 (waypoints) - 정류장이 3개 이상일 때만 추가
        let waypoints = "";
        if (bus.stops.length > 2) {
            waypoints = bus.stops.slice(1, -1)
                .map(s => `${s.location.lng()},${s.location.lat()}`)
                .join('|');
        }

        // 2. 직접 만든 로컬 프록시 서버로 요청을 보냅니다.
        const directionsUrl = `http://localhost:3000/api/directions?start=${start}&goal=${end}&waypoints=${waypoints}&option=trafast`;

        try {
            // 이제 헤더에 API 키를 넣을 필요가 없습니다 (서버에서 처리함)
            const response = await fetch(directionsUrl);

            const data = await response.json();

            if (data.code === 0 && data.route && data.route.trafast) {
                // 도로를 따라가는 상세 좌표 추출
                const path = data.route.trafast[0].path.map(p => new naver.maps.LatLng(p[1], p[0]));

                currentPolyline = new naver.maps.Polyline({
                    path: path,
                    strokeColor: bus.color,
                    strokeOpacity: 0.8,
                    strokeWeight: 6,
                    map: map
                });
            } else {
                throw new Error("결로 검색 결과가 없거나 권한이 부족합니다.");
            }
        } catch (error) {
            console.warn("실제 도로 경로 찾기 실패 (직선으로 대체):", error);
            // Fallback: API 실패 시에는 이전처럼 직선으로 연결
            const linePath = bus.stops.map(s => s.location);
            currentPolyline = new naver.maps.Polyline({
                path: linePath,
                strokeColor: bus.color,
                strokeOpacity: 0.5,
                strokeWeight: 4,
                map: map
            });
        }

        // 정류장 마커들은 그대로 유지
        const bounds = new naver.maps.LatLngBounds();
        bus.stops.forEach((stop, index) => {
            bounds.extend(stop.location);

            if (!stop.name.includes("청담")) {
                const marker = new naver.maps.Marker({
                    position: stop.location,
                    map: map,
                    icon: {
                        content: `<div style="width:20px; height:20px; background:white; border:4px solid ${bus.color}; border-radius:50%; box-shadow:0 3px 6px rgba(0,0,0,0.3);"></div>`,
                        anchor: new naver.maps.Point(10, 10)
                    }
                });

                const iw = new naver.maps.InfoWindow({
                    content: `<div class="custom-infowindow">${stop.name}<span>${stop.time}</span></div>`,
                    borderWidth: 0,
                    backgroundColor: 'transparent',
                    disableAnchor: true,
                    pixelOffset: new naver.maps.Point(0, -15)
                });

                naver.maps.Event.addListener(marker, "click", () => {
                    currentInfoWindows.forEach(w => w.close());
                    iw.open(map, marker);
                });

                currentMarkers.push(marker);
                currentInfoWindows.push(iw);
            } else {
                currentMarkers.push(academyMarker);
                currentInfoWindows.push(new naver.maps.InfoWindow({ content: stop.name }));
            }
        });

        map.fitBounds(bounds);
    }

    dragHandle.onclick = () => bottomSheet.classList.toggle("open");
    adminBtn.onclick = () => {
        const pw = prompt("비밀번호:");
        if (pw === "ytcdi") window.open("https://docs.google.com/spreadsheets/d/1RGS9OnisfWe8sMet5YyKq990YGV6dCS-bdbWNfFxV2o/edit");
    };

    // 실행 시작: 지도를 먼저 초기화하고, 데이터는 비동기로 로드
    initMap();
    loadDataFromSheet();
});
