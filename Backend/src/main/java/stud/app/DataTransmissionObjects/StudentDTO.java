package stud.app.DataTransmissionObjects;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import stud.app.Enums.Gender;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class StudentDTO {
    private Long id;
    private String massarCode;
    private String familyName;
    private String name;
    private Gender gender;
    private LocalDate birthDate;
    private String birthPlace;
    private boolean archived;
    private Long classId;
    private String className;
    private Long schoolYearId;
    private String schoolYearLabel;
}
