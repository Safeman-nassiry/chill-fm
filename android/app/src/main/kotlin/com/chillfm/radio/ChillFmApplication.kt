package com.chillfm.radio

import android.app.Application
import com.chillfm.radio.audio.AmbienceEngine
import com.chillfm.radio.audio.RadioPlaybackController
import com.chillfm.radio.data.LocalStore
import com.chillfm.radio.data.RadioRepository

class ChillFmApplication : Application() {
    lateinit var localStore: LocalStore
        private set
    lateinit var radioRepository: RadioRepository
        private set
    lateinit var ambienceEngine: AmbienceEngine
        private set
    lateinit var playbackController: RadioPlaybackController
        private set

    override fun onCreate() {
        super.onCreate()
        localStore = LocalStore(this)
        radioRepository = RadioRepository(this, localStore)
        ambienceEngine = AmbienceEngine()
        playbackController = RadioPlaybackController(
            appContext = this,
            store = localStore,
            repository = radioRepository,
            ambience = ambienceEngine
        )
    }
}
