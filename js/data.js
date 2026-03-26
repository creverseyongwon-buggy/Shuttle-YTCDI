// 가상의 셔틀버스 위치 및 정류장 데이터
// 추후 실제 데이터로 대체하거나 서버 API 연동
const shuttleData = {
    // 학원 기본 위치 (도착 기준점)
    academyLocation: { lat: 37.525540, lng: 127.047530 },

    shuttles: [
        {
            id: "bus_1",
            name: "1호차 (압구정/신사 방면)",
            color: "#FF5252", // 테마 색상 (빨강)
            stops: [
                { stopId: "1_1", name: "압구정역 3번 출구 앞", location: { lat: 37.527376, lng: 127.028442 }, time: "14:10" },
                { stopId: "1_2", name: "신사동 주민센터", location: { lat: 37.523450, lng: 127.022300 }, time: "14:20" },
                { stopId: "1_3", name: "도산공원 사거리", location: { lat: 37.521800, lng: 127.034500 }, time: "14:30" }
            ],
            // 버스가 이동하는 상세 경로선 좌표들
            routePath: [
                { lat: 37.527376, lng: 127.028442 }, // 출발
                { lat: 37.523450, lng: 127.022300 }, // 경유
                { lat: 37.521800, lng: 127.034500 }, // 경유
                { lat: 37.525540, lng: 127.047530 }  // 학원 도착
            ]
        },
        {
            id: "bus_2",
            name: "2호차 (삼성/대치 방면)",
            color: "#448AFF", // 테마 색상 (파랑)
            stops: [
                { stopId: "2_1", name: "삼성역 5번 출구", location: { lat: 37.508838, lng: 127.063160 }, time: "14:05" },
                { stopId: "2_2", name: "휘문고교 사거리", location: { lat: 37.505500, lng: 127.060100 }, time: "14:15" },
                { stopId: "2_3", name: "은마아파트 북문", location: { lat: 37.498800, lng: 127.065500 }, time: "14:25" }
            ],
            routePath: [
                { lat: 37.508838, lng: 127.063160 },
                { lat: 37.505500, lng: 127.060100 },
                { lat: 37.498800, lng: 127.065500 },
                { lat: 37.525540, lng: 127.047530 }
            ]
        },
        {
            id: "bus_3",
            name: "3호차 (청담/논현 방면)",
            color: "#00BFA5", // 테마 색상 (민트)
            stops: [
                { stopId: "3_1", name: "강남구청역 1번출구", location: { lat: 37.517200, lng: 127.041200 }, time: "14:20" },
                { stopId: "3_2", name: "학동역 10번출구", location: { lat: 37.514400, lng: 127.031500 }, time: "14:30" }
            ],
            routePath: [
                { lat: 37.517200, lng: 127.041200 },
                { lat: 37.514400, lng: 127.031500 },
                { lat: 37.525540, lng: 127.047530 }
            ]
        }
    ]
};
