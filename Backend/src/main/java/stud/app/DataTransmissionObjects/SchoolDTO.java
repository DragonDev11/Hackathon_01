package stud.app.DataTransmissionObjects;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SchoolDTO {
    private Long id;
    private String name;
    private String city;
    private String academy;
    private String province;
    private String municipality;
    private LocalDateTime creationDate;
    private LocalDateTime updateDate;
    private int numClasses;
    private int numLinks;
}
