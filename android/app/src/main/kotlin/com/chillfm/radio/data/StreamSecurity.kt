package com.chillfm.radio.data

import java.net.InetAddress
import java.net.URI

/**
 * Hardened stream URL validator preventing SSRF, local network probing,
 * embedded credentials, control characters, and non-HTTP(S) schemes.
 */
object StreamSecurity {
    private const val MAX_URL_LENGTH = 2048

    fun validateStreamUrl(raw: String): Result<String> {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) {
            return Result.failure(IllegalArgumentException("Stream URL must not be empty."))
        }
        if (trimmed.length > MAX_URL_LENGTH) {
            return Result.failure(IllegalArgumentException("Stream URL exceeds maximum length."))
        }
        if (trimmed.any { it.code <= 0x1F || it.code == 0x7F || it.isWhitespace() }) {
            return Result.failure(IllegalArgumentException("Stream URL contains forbidden characters."))
        }

        val uri = runCatching { URI(trimmed) }.getOrElse {
            return Result.failure(IllegalArgumentException("Invalid stream URL syntax."))
        }

        val scheme = uri.scheme?.lowercase()
        if (scheme != "http" && scheme != "https") {
            return Result.failure(IllegalArgumentException("Only http:// and https:// URLs are supported."))
        }

        if (!uri.rawUserInfo.isNullOrEmpty()) {
            return Result.failure(IllegalArgumentException("Embedded credentials are not allowed."))
        }

        val rawHost = uri.host?.trimEnd('.')?.lowercase()
        if (rawHost.isNullOrEmpty()) {
            return Result.failure(IllegalArgumentException("Stream URL must include a valid host."))
        }

        if (isForbiddenHost(rawHost)) {
            return Result.failure(IllegalArgumentException("Local or private network URLs are blocked."))
        }

        return Result.success(uri.toASCIIString())
    }

    private fun isForbiddenHost(host: String): Boolean {
        if (host == "localhost" ||
            host == "0.0.0.0" ||
            host == "::1" ||
            host == "[::1]" ||
            host.endsWith(".localhost") ||
            host.endsWith(".local") ||
            host.endsWith(".internal") ||
            host.endsWith(".home.arpa")
        ) {
            return true
        }

        val unbracketed = host.removePrefix("[").removeSuffix("]")
        if (looksLikeIpLiteral(unbracketed)) {
            val addr = runCatching { InetAddress.getByName(unbracketed) }.getOrNull() ?: return true
            if (isForbiddenAddress(addr)) return true
        }
        return false
    }

    private fun looksLikeIpLiteral(host: String): Boolean {
        if (host.contains(':')) return true
        return host.all { it.isDigit() || it == '.' }
    }

    private fun isForbiddenAddress(addr: InetAddress): Boolean {
        if (addr.isAnyLocalAddress ||
            addr.isLoopbackAddress ||
            addr.isLinkLocalAddress ||
            addr.isSiteLocalAddress ||
            addr.isMulticastAddress
        ) {
            return true
        }
        val bytes = addr.address
        if (bytes.size == 4) {
            val b0 = bytes[0].toInt() and 0xFF
            val b1 = bytes[1].toInt() and 0xFF
            // 0.0.0.0/8, 100.64.0.0/10 (CGNAT), 198.18.0.0/15, 240.0.0.0/4
            if (b0 == 0) return true
            if (b0 == 100 && (b1 and 0xC0) == 64) return true
            if (b0 == 198 && (b1 == 18 || b1 == 19)) return true
            if (b0 >= 240) return true
        } else if (bytes.size == 16) {
            val first = bytes[0].toInt() and 0xFF
            // Unique local fc00::/7
            if ((first and 0xFE) == 0xFC) return true
        }
        return false
    }
}
