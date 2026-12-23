package stud.app;

import org.junit.jupiter.api.Test;
import stud.app.DataTransmissionObjects.AiDTOs.AiChatMessageDTO;
import stud.app.Entities.ClassEntity;
import stud.app.Entities.Semester;
import stud.app.Entities.Student;
import stud.app.Exceptions.BadRequestException;
import stud.app.Services.GeminiAiService;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.lang.reflect.Method;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class GeminiAiServiceTest {

    private final ObjectMapper mapper = new ObjectMapper();
    private final GeminiAiService service = new GeminiAiService(
        null, null, null, null, null, null, null, null, null, null, null, null
    );

    @Test
    void systemPromptIncludesMassarRoleAndLanguageAndSnapshot() throws Exception {
        ClassEntity cls = ClassEntity.builder().id(10L).name("3APIC-1").build();
        Semester sem = Semester.builder().id(2L).number(1).build();
        Student st = Student.builder().id(5L).massarCode("M123456789").familyName("Alami").name("Sara").archived(false).build();

        Method m = GeminiAiService.class.getDeclaredMethod(
            "buildSystemPrompt",
            String.class, ClassEntity.class, Semester.class, Student.class, String.class, String.class
        );
        m.setAccessible(true);
        String prompt = (String) m.invoke(service, "SNAPSHOT_MARKER_322", cls, sem, st, "DARIJA", "Encouraging");

        assertTrue(prompt.contains("MassarAI"));
        assertTrue(prompt.contains("SNAPSHOT_MARKER_322"));
        assertTrue(prompt.contains("3APIC-1"));
        assertTrue(prompt.contains("M123456789"));
        assertTrue(prompt.contains("Darija"));
        assertTrue(prompt.contains("Encouraging"));
        assertTrue(prompt.contains("NEVER invent"));
    }

    @Test
    void geminiPayloadFormatsSystemInstructionAndHistory() throws Exception {
        Method m = GeminiAiService.class.getDeclaredMethod(
            "buildGeminiPayload",
            String.class, List.class, String.class
        );
        m.setAccessible(true);
        List<AiChatMessageDTO> history = List.of(
            AiChatMessageDTO.builder().role("user").content("First question").build(),
            AiChatMessageDTO.builder().role("assistant").content("First reply").build(),
            AiChatMessageDTO.builder().role("user").content("   ").build()
        );
        String json = (String) m.invoke(service, "SYS_PROMPT", history, "Who is ranked #1?");
        JsonNode root = mapper.readTree(json);

        assertEquals("SYS_PROMPT", root.path("system_instruction").path("parts").get(0).path("text").asText());
        JsonNode contents = root.path("contents");
        assertEquals(3, contents.size());
        assertEquals("user", contents.get(0).path("role").asText());
        assertEquals("model", contents.get(1).path("role").asText());
        assertEquals("user", contents.get(2).path("role").asText());
        assertEquals("Who is ranked #1?", contents.get(2).path("parts").get(0).path("text").asText());
    }

    @Test
    void parseGeminiResponseHandlesSuccessAndErrors() throws Exception {
        Method m = GeminiAiService.class.getDeclaredMethod("parseGeminiResponse", int.class, String.class);
        m.setAccessible(true);

        String okBody = """
            {
              "candidates": [{
                "content": { "parts": [{ "text": "Hello teacher!" }] }
              }],
              "usageMetadata": { "promptTokenCount": 420, "candidatesTokenCount": 18 }
            }
            """;
        Object res = m.invoke(service, 200, okBody);
        Method textMethod = res.getClass().getDeclaredMethod("text");
        textMethod.setAccessible(true);
        Method promptTokensMethod = res.getClass().getDeclaredMethod("promptTokens");
        promptTokensMethod.setAccessible(true);
        Method completionTokensMethod = res.getClass().getDeclaredMethod("completionTokens");
        completionTokensMethod.setAccessible(true);
        assertEquals("Hello teacher!", textMethod.invoke(res));
        assertEquals(420, promptTokensMethod.invoke(res));
        assertEquals(18, completionTokensMethod.invoke(res));

        String errBody = """
            { "error": { "code": 401, "message": "API key not valid." } }
            """;
        try {
            m.invoke(service, 401, errBody);
            fail("Expected BadRequestException on HTTP 401");
        } catch (java.lang.reflect.InvocationTargetException ex) {
            assertInstanceOf(BadRequestException.class, ex.getCause());
            assertTrue(ex.getCause().getMessage().contains("API key not valid."));
        }
    }
}
