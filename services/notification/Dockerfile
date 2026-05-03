FROM maven:3.9-eclipse-temurin-21-alpine AS builder
WORKDIR /app
COPY pom.xml .
RUN mvn dependency:go-offline -B
COPY src ./src
RUN mvn package -DskipTests -B

FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=builder /app/target/quarkus-app/lib ./lib
COPY --from=builder /app/target/quarkus-app/app ./app
COPY --from=builder /app/target/quarkus-app/quarkus ./quarkus
COPY --from=builder /app/target/quarkus-app/quarkus-run.jar ./quarkus-run.jar
EXPOSE 8082
CMD ["java", "-jar", "quarkus-run.jar"]
