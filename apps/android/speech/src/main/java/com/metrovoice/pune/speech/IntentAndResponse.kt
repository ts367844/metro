package com.metrovoice.pune.speech

import com.metrovoice.pune.domain.StationAliasModel
import com.metrovoice.pune.domain.StationModel
import kotlin.math.max
import kotlin.math.min

data class MatchCandidate(
    val stationId: String,
    val nameEn: String,
    val score: Double,
)

class StationMatcher(
    private val stations: List<StationModel>,
    private val aliases: List<StationAliasModel>,
) {
    private val stationMap = stations.associateBy { it.id }

    private fun normalize(s: String): String =
        s.lowercase().replace(Regex("[^\\p{L}\\p{N}\\s]"), " ").replace(Regex("\\s+"), " ").trim()

    private fun levenshtein(a: String, b: String): Int {
        val dp = Array(a.length + 1) { IntArray(b.length + 1) }
        for (i in 0..a.length) dp[i][0] = i
        for (j in 0..b.length) dp[0][j] = j
        for (i in 1..a.length) {
            for (j in 1..b.length) {
                val cost = if (a[i - 1] == b[j - 1]) 0 else 1
                dp[i][j] = min(min(dp[i - 1][j] + 1, dp[i][j - 1] + 1), dp[i - 1][j - 1] + cost)
            }
        }
        return dp[a.length][b.length]
    }

    fun match(query: String, limit: Int = 3): List<MatchCandidate> {
        val q = normalize(query)
        if (q.isEmpty()) return emptyList()

        val entries = buildList {
            stations.forEach { s ->
                listOf(s.name_en, s.name_mr, s.name_hi, s.code).forEach { add(s.id to normalize(it)) }
            }
            aliases.forEach { a ->
                add(a.station_id to normalize(a.text))
                a.phonetic_key?.let { add(a.station_id to normalize(it)) }
            }
        }

        val best = mutableMapOf<String, MatchCandidate>()
        for ((stationId, target) in entries) {
            if (target.isEmpty()) continue
            val score = when {
                target == q -> 1.0
                target.contains(q) || q.contains(target) ->
                    max(0.78, min(q.length, target.length).toDouble() / max(q.length, target.length))
                else -> {
                    val dist = levenshtein(q, target)
                    max(0.0, 1.0 - dist.toDouble() / max(q.length, target.length))
                }
            }
            if (score >= 0.45 && score > (best[stationId]?.score ?: 0.0)) {
                val stn = stationMap[stationId] ?: continue
                best[stationId] = MatchCandidate(stationId, stn.name_en, score)
            }
        }
        return best.values.sortedByDescending { it.score }.take(limit)
    }
}

data class ParsedVoiceIntent(
    val intent: String,
    val originStationId: String? = null,
    val destinationStationId: String? = null,
    val stationId: String? = null,
    val confidence: Double = 0.0,
    val needsConfirmation: Boolean = false,
    val candidates: List<MatchCandidate> = emptyList(),
    val rawText: String,
)

class IntentParser(
    stations: List<StationModel>,
    aliases: List<StationAliasModel>,
) {
    private val matcher = StationMatcher(stations, aliases)

    fun parse(rawText: String): ParsedVoiceIntent {
        val lower = rawText.trim().lowercase()
        if (Regex("\\b(repeat|say again|पुन्हा सांगा|दोहराओ)\\b").containsMatchIn(lower)) {
            return ParsedVoiceIntent("REPEAT_LAST", confidence = 0.96, rawText = rawText)
        }
        if (Regex("\\b(slower|slow down|हळू बोला|धीरे बोलो)\\b").containsMatchIn(lower)) {
            return ParsedVoiceIntent("SPEAK_SLOWER", confidence = 0.96, rawText = rawText)
        }
        if (Regex("\\b(louder|volume up|मोठ्याने बोला|तेज बोलो)\\b").containsMatchIn(lower)) {
            return ParsedVoiceIntent("SPEAK_LOUDER", confidence = 0.96, rawText = rawText)
        }
        if (Regex("\\b(i boarded|boarded|मी बसलो|मैं चढ़ गया)\\b").containsMatchIn(lower)) {
            return ParsedVoiceIntent("BOARDED_TRAIN", confidence = 0.94, rawText = rawText)
        }
        if (Regex("\\b(sos|emergency|helpline|मदत|हेल्पलाइन)\\b").containsMatchIn(lower)) {
            return ParsedVoiceIntent("SOS_HELP", confidence = 0.95, rawText = rawText)
        }

        val fromTo = Regex("(?:from\\s+)?(.+?)\\s+(?:to|towards|ते)\\s+(.+)", RegexOption.IGNORE_CASE).find(rawText)
        if (fromTo != null) {
            val orig = matcher.match(fromTo.groupValues[1])
            val dest = matcher.match(fromTo.groupValues[2])
            if (orig.isNotEmpty() && dest.isNotEmpty()) {
                val minScore = min(orig.first().score, dest.first().score)
                val isFare = lower.contains("fare") || lower.contains("ticket") || lower.contains("तिकीट")
                return ParsedVoiceIntent(
                    intent = if (isFare) "GET_FARE" else "FIND_ROUTE",
                    originStationId = orig.first().stationId,
                    destinationStationId = dest.first().stationId,
                    confidence = minScore,
                    needsConfirmation = minScore < 0.72,
                    candidates = if (minScore < 0.72) orig + dest else emptyList(),
                    rawText = rawText,
                )
            }
        }

        val single = matcher.match(rawText)
        if (single.isNotEmpty() && single.first().score >= 0.72) {
            return ParsedVoiceIntent(
                intent = if (lower.contains("exit") || lower.contains("gate")) "NEAREST_EXIT" else "STATION_INFO",
                stationId = single.first().stationId,
                confidence = single.first().score,
                rawText = rawText,
            )
        }

        return ParsedVoiceIntent("UNKNOWN", confidence = 0.25, rawText = rawText)
    }
}

object ResponseComposer {
    fun composeRouteSummary(stops: Int, etaMin: Int, fareInr: Int, lang: String): String =
        when (lang) {
            "mr" -> "$stops थांबे, $etaMin मिनिटे, भाडे $fareInr रुपये."
            "hi" -> "$stops स्टॉप, $etaMin मिनट, किराया $fareInr रुपये."
            else -> "$stops stops, $etaMin minutes, fare $fareInr rupees."
        }

    fun composeDidYouMean(stationName: String, lang: String): String =
        when (lang) {
            "mr" -> "तुम्हाला $stationName म्हणायचे आहे का?"
            "hi" -> "क्या आपका मतलब $stationName है?"
            else -> "Did you mean $stationName?"
        }
}
