pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "MetroVoicePune"
include(
    ":app",
    ":core",
    ":data",
    ":domain",
    ":speech",
    ":audio",
    ":feature-assistant",
    ":feature-map",
    ":feature-route",
    ":feature-trip",
    ":feature-alerts",
    ":feature-settings"
)
