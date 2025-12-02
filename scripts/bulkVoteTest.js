// scripts/bulkVoteTest.js
import fetch from 'node-fetch'

const API_URL = 'http://localhost:3000/api/vote/create'
const NUM_VOTES = 300
const MAX_CANDIDATES = 8

async function runTest() {
  let success = 0
  let fail = 0

  const startTime = Date.now()

  for (let i = 0; i < NUM_VOTES; i++) {
    const walletAddress = `0x${(Math.random() * 1e16)
      .toString(16)
      .padStart(16, '0')}`
    const candidate = Math.floor(Math.random() * MAX_CANDIDATES)
    const nullifierHash = `0x${(Math.random() * 1e16)
      .toString(16)
      .padStart(16, '0')}`

    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ walletAddress, candidate, nullifierHash }),
      })

      if (!res.ok) {
        fail++
        console.log(`❌ ${i + 1}: ${res.status} ${res.statusText}`)
      } else {
        success++
        console.log(`✅ ${i + 1}: 요청 성공`)
      }
    } catch (err) {
      fail++
      let message = ''
      if (err instanceof Error) {
        message = err.message
      } else {
        message = String(err)
      }
      console.log(`❌ ${i + 1}: 요청 실패 - ${message}`)
    }
  }

  const endTime = Date.now()
  const totalTime = endTime - startTime
  const avgTime = (totalTime / NUM_VOTES).toFixed(1)

  console.log(`\n총 ${NUM_VOTES}건 중 성공: ${success}, 실패: ${fail}`)
  console.log(`총 소요 시간: ${totalTime}ms, 평균: ${avgTime}ms`)
}

runTest()
