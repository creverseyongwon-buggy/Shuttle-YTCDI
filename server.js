const express = require('express');
const cors = require('cors');
const axios = require('axios');
const path = require('path');
const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// [필독] 이 키값들이 콘솔의 'b8hqpeaq8k' 앱에 속한 SecretKey가 맞는지 마지막으로 확인해주세요!
const CLIENT_ID = 'b8hqpeaq8k';
const CLIENT_SECRET = 'sCqeQqvfEQrbopO3F610DIv9edCbLbqkva70ZEex';

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/api/directions', async (req, res) => {
    try {
        const { start, goal, waypoints, option } = req.query;

        // 1. 네이버가 싫어하는 '빈 파라미터' 제거
        const params = { start, goal, option };
        if (waypoints && waypoints.trim() !== "") {
            params.waypoints = waypoints;
        }

        console.log(`[네이버 요청] ${params.start} -> ${params.goal}`);

        // 2. Directions 15 주소를 기본으로 시도
        const response = await axios.get('https://maps.apigw.ntruss.com/map-direction-15/v1/driving', {
            params: params,
            headers: {
                'X-NCP-APIGW-API-KEY-ID': CLIENT_ID,
                'X-NCP-APIGW-API-KEY': CLIENT_SECRET,
                'Accept': 'application/json'
            }
        });

        res.json(response.data);
    } catch (error) {
        // 에러 발생 시 상세 로그 (이게 나와야 범인을 잡습니다)
        const status = error.response ? error.response.status : 500;
        const data = error.response ? error.response.data : error.message;

        console.error('--- 네이버 호출 실패 ---');
        console.error(`상태코드: ${status}`);
        console.error(`내용: ${JSON.stringify(data)}`);

        res.status(status).json(data);
    }
});

app.listen(PORT, () => {
    console.log(`서버 작동 중: http://localhost:${PORT}`);
});
