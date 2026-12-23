package stud.app.Controllers;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import stud.app.DataTransmissionObjects.AiDTOs.AiChatRequest;
import stud.app.DataTransmissionObjects.AiDTOs.AiChatResponse;
import stud.app.DataTransmissionObjects.AiDTOs.AiStatusResponse;
import stud.app.Services.GeminiAiService;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiController {

    private final GeminiAiService geminiAiService;

    @GetMapping("/status")
    public AiStatusResponse status() {
        return geminiAiService.getStatus();
    }

    @PostMapping("/chat")
    public AiChatResponse chat(@RequestBody AiChatRequest request) {
        return geminiAiService.chat(request);
    }
}
