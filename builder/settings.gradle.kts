rootProject.name = "pledger-ui"

pluginManagement {
    plugins {
        id("java")
        id("io.micronaut.library").version("5.1.0")

        id("signing")
        id("maven-publish")
    }
}

dependencyResolutionManagement {
    @Suppress("UnstableApiUsage") // It's gradle, any of their APIs can be considered unstable
    repositories {
        mavenCentral()
    }
}
